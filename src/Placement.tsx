import { useEffect, useRef, useState } from "react";
import { Check, Compass, Flag } from "lucide-react";
import { useCatalog } from "./Catalog";
import type { Profile } from "./model";
import { finishedPlacementTopics, placementAccess, placementCursor, placementQuestionCount } from "./placementSession";
import { knowledgeCredit } from "./scoring";

export function Placement({
  p,
  routeIds,
  begin,
  submit,
  reset,
}: {
  p: Profile;
  routeIds?: string[];
  begin: (ids: string[]) => Promise<void>;
  submit: (id: string, position: number, answer: string | null) => Promise<void>;
  reset: (id: string) => Promise<void>;
}) {
  const lessons = useCatalog();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const submitting = useRef(false);
  const scope = routeIds ? lessons.filter((lesson) => routeIds.includes(lesson.id))
    : lessons.filter(({ id }) => !id.startsWith("elective-"));
  const pending = scope.filter((lesson) => !p.completed.includes(lesson.id) && placementAccess(p, lesson, now).status === "ready");
  const session = p.placementSession;
  const cursor = session && placementCursor(session, lessons);
  const current = cursor?.status === "question" ? cursor : undefined;
  const waiting = !session && Object.values(p.placementAttempts ?? {}).some((entry) => entry.retryAt > now);
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [waiting]);
  async function run(action: () => Promise<void>) {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    try {
      await action();
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  const answer = (id: string | null) => {
    if (session) void run(() => submit(session.id, session.answers.length, id));
  };
  return (
    <article className="assessment">
      <div className="assessment-symbol">
        <Compass />
      </div>
      <small>{routeIds ? "Пентест и CTF" : "Экзамены"} · Входная диагностика</small>
      <h1>
        {current?.lesson.title ?? (session ? "Результат диагностики" : "Что вы уже знаете?")}
      </h1>
      {!session ? (
        <>
          <p>
            Подтвердите знакомые темы и пропустите соответствующие уроки. Для
            зачёта встроенной темы нужны три верных ответа. Можно выбрать «Пока не
            знаю».
          </p>{" "}
          {pending.length ? (
            <button
              className="primary"
              disabled={busy}
              onClick={() => void run(() => begin(pending.map((lesson) => lesson.id)))}
            >
              {"Начать диагностику"}
            </button>
          ) : scope.every((lesson) => p.completed.includes(lesson.id)) ? (
            <p>
              <Check size={16} /> Все вводные темы зачтены.
            </p>
          ) : <p role="status">Сейчас нет доступных тем для диагностики.</p>}
          {pending.length > 0 && (
            <p>
              {pending.length} тем · {pending.reduce((total, lesson) => total + placementQuestionCount(lesson), 0)} вопросов в полном
              тесте. Ниже можно выбрать одну тему.
            </p>
          )}
          <div className="exam-list">
            {scope.map((l) => {
              const access = placementAccess(p, l, now);
              return (
              <div key={l.id}>
                <b>{l.title}</b>
                {p.completed.includes(l.id) ? (
                  <span>{knowledgeCredit(p, l.id) === 0.5 ? "Подтверждена диагностикой" : "Зачтено"}</span>
                ) : (
                  <button
                    aria-label={"Проверить только: " + l.title}
                    disabled={busy || access.status !== "ready"}
                    onClick={() => void run(() => begin([l.id]))}
                  >
                    {access.status === "waiting"
                      ? `Повтор через ${Math.ceil((access.retryAt - now) / 1000)} с`
                      : access.status === "exhausted" ? "Банк исчерпан" : "Проверить"}
                  </button>
                )}
              </div>
            ); })}
          </div>
        </>
      ) : current ? (
        <>
          <p aria-live="polite">
            Тема {current.topicIndex + 1} из {session.topics.length} · Вопрос {current.questionIndex + 1} из{" "}
            {current.questions.length}
          </p>
          <progress
            aria-label="Ход диагностики"
            value={session.answers.length}
            max={session.topics.reduce((total, { order }) => total + order.length, 0)}
          />
          <h2>{current.question.prompt}</h2>
          <div className="options">
            {current.order.map((id) => (
              <button key={id} disabled={busy} onClick={() => answer(id)}>
                {current.question.options.find((option) => option.id === id)?.text}
              </button>
            ))}
            <button disabled={busy} onClick={() => answer(null)}>
              Пока не знаю
            </button>
          </div>
          <p className="study-context">Можно выйти и продолжить с этого вопроса.</p>
          <button type="button" className="secondary" disabled={busy} onClick={() => void run(() => reset(session.id))}>
            Прервать диагностику
          </button>
        </>
      ) : (
        <>
          {cursor?.status === "changed" && <p role="status">Вопросы изменились. Можно начать новую диагностику.</p>}
          <p>Диагностика открывает следующие темы и даёт половину веса знаний. Полный вес даёт экзамен или связанный практикум.</p>
          {finishedPlacementTopics(session).map((topic) => {
            const lesson = lessons.find((item) => item.id === topic.id);
            if (!lesson) return null;
            return <section className="review-round" key={topic.id}>
              <h2>{lesson.title}</h2>
              <b>
                {p.completed.includes(topic.id)
                  ? "Подтверждена диагностикой"
                  : "Рекомендуем пройти урок"}
              </b>
            </section>;
          })}
          <button type="button" className="secondary" disabled={busy} onClick={() => void run(() => reset(session.id))}>
            Новая диагностика
          </button>{" "}
          <a className="action-link" href="#academy">
            <Flag size={16} /> Открыть Академию
          </a>
        </>
      )}
    </article>
  );
}
