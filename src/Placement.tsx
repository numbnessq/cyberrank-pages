import { useState } from "react";
import { Check, Compass, Flag } from "lucide-react";
import type { Lesson } from "./course";
import { useCatalog } from "./Catalog";
import { questionsFor } from "./assessmentModel";
import type { Profile } from "./model";
type Round = { id: string; answers: number[] };
function mixedIndexes(length: number) {
  const values = Array.from({ length }, (_, index) => index);
  for (let index = values.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [values[index], values[other]] = [values[other], values[index]];
  }
  return values;
}
export function Placement({
  p,
  enrol,
  credit,
}: {
  p: Profile;
  enrol: () => void;
  credit: (
    lesson: Lesson,
    answers: number[],
    alternate: boolean,
  ) => Promise<boolean>;
}) {
  const lessons = useCatalog();
  const [queue, setQueue] = useState<{ lesson: Lesson; alternate: boolean; order: number[][] }[]>(
      [],
    ),
    [rounds, setRounds] = useState<Round[]>([]),
    [answers, setAnswers] = useState<number[]>([]),
    [busy, setBusy] = useState(false);
  const pending = lessons.filter((l) => !p.completed.includes(l.id));
  const entry = queue[rounds.length],
    id = entry?.lesson.id,
    l = entry?.lesson,
    questions = entry ? questionsFor(entry.lesson, entry.alternate) : [];
  const index = answers.length,
    q = id && p.name ? questions[index] : undefined;
  function begin(ids: string[]) {
    setQueue(
      ids.map((id) => {
        const lesson = lessons.find((l) => l.id === id)!;
        const alternate = !!(
            (p.activity || []).filter(
              (a) => a.kind === "placement" && a.subject === lesson.title,
            ).length % 2
        );
        return { lesson, alternate, order: questionsFor(lesson, alternate).map((q) => mixedIndexes(q.choices.length)) };
      }),
    );
    if (!p.name) enrol();
  }
  async function answer(i: number) {
    if (busy || !q || !entry) return;
    const updated = [...answers, i];
    if (updated.length < questions.length) {
      setAnswers(updated);
      return;
    }
    setBusy(true);
    try {
      if (!(await credit(entry.lesson, updated, entry.alternate))) return;
      setRounds([...rounds, { id, answers: updated }]);
      setAnswers([]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="assessment">
      <div className="assessment-symbol">
        <Compass />
      </div>
      <small>Экзамены · Входная диагностика</small>
      <h1>
        {q
          ? l!.title
          : queue.length && p.name
            ? "Результат диагностики"
            : "Что вы уже знаете?"}
      </h1>
      {!queue.length || !p.name ? (
        <>
          <p>
            Подтвердите знакомые темы и пропустите соответствующие уроки. Для
            зачёта нужны два верных ответа по теме. Можно выбрать «Пока не
            знаю».
          </p>{" "}
          {pending.length ? (
            <button
              className="primary"
              onClick={() => begin(pending.map((l) => l.id))}
            >
              {"Начать диагностику"}
            </button>
          ) : (
            <p>
              <Check size={16} /> Все вводные темы зачтены.
            </p>
          )}
          {pending.length > 0 && (
            <p>
              {pending.length} тем · {2 * pending.length} вопросов в полном
              тесте. Ниже можно выбрать одну тему.
            </p>
          )}
          <div className="exam-list">
            {lessons.map((l) => (
              <div key={l.id}>
                <b>{l.title}</b>
                {p.completed.includes(l.id) ? (
                  <span>Зачтено</span>
                ) : (
                  <button
                    aria-label={"Проверить только: " + l.title}
                    onClick={() => begin([l.id])}
                  >
                    Проверить
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      ) : q ? (
        <>
          <p>
            Тема {rounds.length + 1} из {queue.length} · Вопрос {index + 1} из{" "}
            {questions.length}
          </p>
          <progress
            aria-label="Ход диагностики"
            value={rounds.length * 2 + index}
            max={queue.length * 2}
          />
          <h2>{q.prompt}</h2>
          <div className="options">
            {entry.order[index].map((i) => (
              <button key={i} disabled={busy} onClick={() => answer(i)}>
                {q.choices[i]}
              </button>
            ))}
            <button disabled={busy} onClick={() => answer(-1)}>
              Пока не знаю
            </button>
          </div>
        </>
      ) : (
        <>
          <p>Подтверждённые темы уже учтены в карточке и учебном маршруте.</p>
          {rounds.map((r, idx) => (
            <section className="review-round" key={r.id}>
              <h2>{queue[idx].lesson.title}</h2>
              <b>
                {p.completed.includes(r.id)
                  ? "Зачтено"
                  : "Рекомендуем пройти урок"}
              </b>
              {questionsFor(queue[idx].lesson, queue[idx].alternate).map(
                (probe, i) =>
                  r.answers[i] === probe.key ? null : (
                    <p key={i}>{probe.why}</p>
                  ),
              )}
            </section>
          ))}
          <a className="action-link" href="#academy">
            <Flag size={16} /> Открыть Академию
          </a>
        </>
      )}
    </article>
  );
}
