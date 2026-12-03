import { useState, useEffect } from "react";
import { lessons } from "./course";
import { cards, reviewBlockedByExam, type Review } from "./review";
import type { Profile } from "./model";
export function Challenges({
  p,
  plan,
  answer,
}: {
  p: Profile;
  plan: () => Promise<unknown>;
  answer: (id: string, i: number, r: Review) => Promise<boolean>;
}) {
  const [now, setNow] = useState(Date.now),
    [message, setMessage] = useState("");
  const [predictions, setPredictions] = useState<Record<string, number>>({});
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  const skills = lessons.filter(
    (l) => p.completed.includes(l.id) && cards[l.id],
  );
  return (
    <>
      <h1>Испытания</h1>
      <p className="subtitle">
        Повторите тему через сутки, затем через неделю. Два верных ответа подряд
        подтверждают удержание знаний.
      </p>
      {!skills.length && (
        <p>
          Сначала подтвердите тему в Академии или на{" "}
          <a href="#exams">входной диагностике</a>.
        </p>
      )}
      {skills.some((l) => !p.reviews?.[l.id]) && (
        <button onClick={plan}>Запланировать повторение изученных тем</button>
      )}
      {skills.map((l) => {
        const r = p.reviews?.[l.id];
        if (!r) return null;
        const q = cards[l.id][r.attempts % cards[l.id].length];
        return (
          <section className="review-round" key={l.id}>
            <small>{l.track}</small>
            <h2>{l.title}</h2>
            {r.streak >= 2 ? (
              <b>Знание подтверждено повторно</b>
            ) : r.due > now ? (
              <p>
                Следующая проверка —{" "}
                {new Date(r.due).toLocaleString("ru-RU", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            ) : (
              <>
                <p>{q[0]}</p>
                {reviewBlockedByExam(p, l.id, q[4]) ? (
                  <p>Сначала завершите начатую попытку экзамена.</p>
                ) : predictions[l.id] !== r.attempts ? (
                  <>
                    <p className="study-context">Сформулируйте ответ своими словами, затем сверьте его с вариантами.</p>
                    <button onClick={() => setPredictions((previous) => ({ ...previous, [l.id]: r.attempts }))}>
                      Показать варианты после прогноза
                    </button>
                  </>
                ) : <div className="options">
                  {q[1].map((s, i) => (
                    <button
                      key={s}
                      onClick={async () => {
                        if (await answer(l.id, i, r)) {
                          setNow(Date.now());
                          setMessage(
                            (i === q[2] ? "Верно. " : "Пока ошибка. ") + q[3],
                          );
                        }
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>}
              </>
            )}
          </section>
        );
      })}
      <p role="status">{message}</p>
    </>
  );
}
