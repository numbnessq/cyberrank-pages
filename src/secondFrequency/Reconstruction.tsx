import { useState } from "react";
import {
  card,
  linked,
  questions,
  reportTimeline,
  type Morning,
  type MorningAction,
  type MorningClue,
} from "./morning";

const reading = [
  ["draft", "Взять черновик"],
  ["queued", "Снять журнал очереди"],
  ["sent", "Снять журнал доставки"],
  ["clockCheck", "Сверить часы с эталоном"],
] as const;

export function SignedReport() {
  return (
    <section className="sf-finale" aria-label="Сводка подписана">
      <strong>Сводка подписана</strong>
      <p>
        <b>Даня</b> Я написал «Вера отправила в 23:58». Исправил на «приёмник
        подтвердил доставку в 23:58». Для неё это другой рабочий день.
      </p>
      <p>{reportTimeline}</p>
      <p>
        Второй получатель квитанции — <b>порт Кромки</b>. На обороте схемы поста
        герой замечает знакомую отметку F2.
      </p>
    </section>
  );
}
export function Reconstruction({
  m,
  act,
}: {
  m: Morning;
  act: (action: MorningAction) => void;
}) {
  const [picked, setPicked] = useState<MorningClue[]>([]);
  const [field, setField] = useState<"id" | "time" | "account">("id");
  const [offset, setOffset] = useState(0);
  if (m.accepted) return <SignedReport />;
  return (
    <section>
      <p>
        Вера сдала смену в 23:54. На квитанции — 23:58. Разложи свидетельства и
        проверь, что именно произошло между этими отметками.
      </p>
      <div className="sf-row">
        {reading.map(([id, label]) => (
          <button
            key={id}
            onClick={() => act({ kind: "collect", clue: id })}
            disabled={m.found.includes(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <h3>Найденные карточки</h3>
      {!m.found.length && (
        <p>
          Стол пока пуст. Часть записей хранится на посту. Квитанция в телефоне,
          акт передачи — у Веры.
        </p>
      )}
      <div className="sf-evidence-cards">
        {m.found.map((id) => {
          const entry = card(id, m.normalized);
          return (
            <button
              type="button"
              className="sf-evidence-card"
              key={id}
              aria-pressed={picked.includes(id)}
              onClick={() =>
                setPicked((prev) =>
                  prev.includes(id)
                    ? prev.filter((key) => key !== id)
                    : [...prev.slice(-1), id],
                )
              }
            >
              <strong>{entry.name}</strong>
              <span>{entry.text}</span>
            </button>
          );
        })}
      </div>
      <div className="sf-row sf-recon-controls">
        <label>
          Общее поле
          <select
            value={field}
            onChange={(event) => setField(event.target.value as typeof field)}
          >
            <option value="id">Идентификатор сообщения</option>
            <option value="time">Отметка времени</option>
            <option value="account">Служебный аккаунт</option>
          </select>
        </label>
        <button
          disabled={picked.length !== 2}
          onClick={() => {
            act({ kind: "link", cards: [picked[0], picked[1]], field });
            setPicked([]);
          }}
        >
          Связать карточки
        </button>
      </div>
      {m.links.length > 0 && (
        <ul className="sf-recon-links" aria-label="Отмеченные связи">
          {m.links.map(([left, right]) => (
            <li key={left + right}>
              {card(left, false).name} ↔ {card(right, false).name}
            </li>
          ))}
        </ul>
      )}
      {linked(m) && (
        <p className="sf-success">
          Черновик, очередь, отправка и приём связаны одним сообщением.
        </p>
      )}
      <div className="sf-row sf-recon-controls">
        <label>
          Поправка для часов поста
          <select
            value={offset}
            onChange={(event) => setOffset(Number(event.target.value))}
          >
            <option value={0}>Без поправки</option>
            <option value={4}>Прибавить 4 минуты</option>
            <option value={-4}>Вычесть 4 минуты</option>
          </select>
        </label>
        <button onClick={() => act({ kind: "normalize", minutes: offset })}>
          Привести к опорному времени
        </button>
      </div>
      <section className="sf-board" aria-label="Учебная очередь">
        <small>Учебная копия · рабочее место оператора заблокировано</small>
        <p>
          {m.replayed
            ? "Канал F2 восстановлен → f2-queue отправила 219 автоматически."
            : "Выпуск 219 ждёт связи с приёмником."}
        </p>
        <button onClick={() => act({ kind: "replay" })}>
          Воспроизвести восстановление связи
        </button>
        {m.replayed && (
          <small>
            Опыт проверяет возможность такой доставки. О вчерашней отправке
            говорит журнал.
          </small>
        )}
      </section>
      <h3>Вывод для Дани</h3>
      {questions.map((q, i) => (
        <fieldset className="sf-reason" key={q.title}>
          <legend>{q.title}</legend>
          {q.answers.map((answer, j) => (
            <label key={answer}>
              <input
                type="radio"
                name={"morning-" + i}
                checked={m.answers[i as 0 | 1 | 2] === j}
                onChange={() =>
                  act({ kind: "answer", index: i as 0 | 1 | 2, choice: j })
                }
              />
              {answer}
            </label>
          ))}
        </fieldset>
      ))}
      {m.notice && <p role="status">{m.notice}</p>}
      <button
        className="sf-main-button"
        onClick={() => act({ kind: "submit" })}
      >
        Отправить вывод Дане
      </button>
    </section>
  );
}
