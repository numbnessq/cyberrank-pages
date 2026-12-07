import { useState } from "react";
import {
  card,
  fieldLabels,
  leads,
  linked,
  local,
  postPulse,
  referencePulse,
  reportTimeline,
  type Field,
  type Lead,
  type Morning,
  type MorningAction,
  type MorningClue,
  type Pointer,
  type Resolution,
} from "./morning";

const reading = [
  ["draft", "Взять черновик выпуска"],
  ["queued", "Снять журнал очереди"],
  ["sent", "Снять журнал доставки"],
  ["clockCheck", "Сверить часы с эталоном"],
] as const;
const displayOrder: MorningClue[] = [
  "handoff",
  "receipt",
  "draft",
  "queued",
  "nearby",
  "sent",
  "photo",
  "clockCheck",
];
const fields: Field[] = ["id", "time", "account"];
type Resolve = (action: Resolution) => void;

export function SignedReport({
  m,
  resolve,
  atVera = false,
}: {
  m: Morning;
  resolve: Resolve;
  atVera?: boolean;
}) {
  return (
    <section className="sf-finale" aria-label="Сводка подписана">
      <strong>Сводка подписана</strong>
      <p>{reportTimeline}</p>
      {!m.method && (
        <div className="sf-row">
          <button onClick={() => resolve("visit")}>
            Отнести исправление Вере
          </button>
          <button onClick={() => resolve("call")}>
            Попросить Даню сообщить ей самому
          </button>
        </div>
      )}
      {m.method === "visit" &&
        !m.told &&
        (atVera ? (
          <button onClick={() => resolve("tell")}>
            Показать Вере исправление
          </button>
        ) : (
          <p>Вера ждёт у восточного входа.</p>
        ))}
      {m.told && m.method === "visit" && (atVera || m.closed) && (
        <>
          <p>
            Вера читает текст, достаёт из кармана сложенный лист и убирает его
            обратно.
          </p>
          <p>
            <b>Вера.</b> Я с утра объяснительную писала. Три раза начинала.
          </p>
          <p>
            <b>Ты.</b> Что теперь с ней?
          </p>
          <p>
            <b>Вера.</b> Теперь — домой. У меня смена вообще-то вчера
            закончилась.
          </p>
        </>
      )}
      {m.told && m.method === "call" && (
        <>
          <p>Даня звонит Вере. Ты слышишь его голос по громкой связи.</p>
          <p>
            <b>Даня.</b> Вера, это я написал, что вы отправили выпуск после
            смены. Я перепутал отправку с подтверждением. Уже исправил сводку и
            сам объясню это руководителю.
          </p>
          <p>
            <b>Вера.</b> Спасибо, что позвонил. Я тогда домой.
          </p>
        </>
      )}
      {m.told && !m.closed && (m.method === "call" || atVera) && (
        <button onClick={() => resolve("close")}>Завершить разговор</button>
      )}
      {m.closed && (
        <p>
          Смена Веры закрыта. Даня присылает копию маршрута квитанции. Второй
          получатель — <b>порт Кромки</b>. На обороте схемы поста та же отметка
          F2.
        </p>
      )}
    </section>
  );
}

function ClockCheck({
  m,
  act,
  notice,
}: {
  m: Morning;
  act: (action: MorningAction) => void;
  notice?: string;
}) {
  const [offset, setOffset] = useState<number>(m.normalized ? 4 : 0);
  const known = m.found.includes("clockCheck");
  const checked = postPulse + offset;
  return (
    <section className="sf-board" aria-label="Часы поста">
      <h3>Часы поста</h3>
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
          Применить поправку
        </button>
      </div>
      <p aria-live="polite">
        {known ? (
          <>
            Компьютер поста <b>{local(postPulse)}</b> → <b>{local(checked)}</b>.
            Эталон станции <b>{local(referencePulse)}</b>.{" "}
            {checked === referencePulse
              ? "Импульсы совпали."
              : "Импульсы расходятся."}
          </>
        ) : (
          "Для сравнения нужен контрольный импульс с компьютера поста."
        )}
      </p>
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}

function Replay({
  m,
  act,
  notice,
}: {
  m: Morning;
  act: (action: MorningAction) => void;
  notice?: string;
}) {
  const [attachment, setAttachment] = useState<MorningClue | "">("");
  const received = m.demo === "received";
  return (
    <section className="sf-board" aria-label="Опыт на учебной очереди">
      <h3>Опыт на учебной очереди</h3>
      <div className="sf-replay" data-received={received}>
        <div>
          <strong>Рабочее место</strong>
          <span>Заблокировано</span>
        </div>
        <div>
          <strong>Очередь</strong>
          <span>{received ? "Пусто" : "1 выпуск ждёт канала"}</span>
        </div>
        <div>
          <strong>Приёмник</strong>
          <span aria-live="polite">
            {received ? "Квитанция получена" : "Связи нет"}
          </span>
        </div>
        {received && <span className="sf-replay-packet" aria-hidden="true" />}
      </div>
      {!received && (
        <>
          <fieldset className="sf-reason">
            <legend>
              Оператор вышел. Что будет с ожидающим сообщением, когда вернётся
              канал?
            </legend>
            {(
              [
                ["wait", "Останется в очереди"],
                ["send", "Уйдёт при восстановлении"],
                ["skipped", "Пропустить прогноз"],
              ] as const
            ).map(([answer, label]) => (
              <label key={answer}>
                <input
                  type="radio"
                  name="sf-forecast"
                  checked={m.forecast === answer}
                  onChange={() => act({ kind: "forecast", forecast: answer })}
                />
                {label}
              </label>
            ))}
          </fieldset>
          <button onClick={() => act({ kind: "replay" })}>
            Восстановить канал
          </button>
        </>
      )}
      {received && (
        <button onClick={() => act({ kind: "resetDemo" })}>
          Вернуть исходное состояние
        </button>
      )}
      {m.replayed && (
        <>
          <p>
            Мы показали, что это возможно. Какая запись говорит, что вчера
            произошло именно так?
          </p>
          <div className="sf-row sf-recon-controls">
            <label>
              Запись о вчерашнем событии
              <select
                value={attachment}
                onChange={(event) =>
                  setAttachment(event.target.value as MorningClue | "")
                }
              >
                <option value="">Выбрать документ</option>
                {displayOrder
                  .filter((id) => m.found.includes(id))
                  .map((id) => (
                    <option value={id} key={id}>
                      {card(id, m.normalized).name}
                    </option>
                  ))}
              </select>
            </label>
            <button
              disabled={!attachment}
              onClick={() =>
                attachment && act({ kind: "attach", clue: attachment })
              }
            >
              Приложить запись
            </button>
          </div>
          {m.attached && (
            <p className="sf-success">Журнал фактической отправки приложен.</p>
          )}
        </>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}

export function Reconstruction({
  m,
  act,
  resolve,
}: {
  m: Morning;
  act: (action: MorningAction) => void;
  resolve: Resolve;
}) {
  const [picked, setPicked] = useState<Pointer>();
  const [noticeArea, setNoticeArea] = useState<
    "fields" | "clock" | "replay" | "summary"
  >("summary");
  function interact(action: MorningAction, area: typeof noticeArea) {
    setNoticeArea(area);
    act(action);
  }
  const notice = (area: typeof noticeArea) =>
    area === noticeArea ? m.notice : undefined;
  const visible = displayOrder.filter((id) => m.found.includes(id));
  if (m.accepted) return <SignedReport m={m} resolve={resolve} />;
  const matches = (clue: MorningClue, field: Field) =>
    picked?.clue === clue && picked.field === field;
  function chooseField(clue: MorningClue, field: Field) {
    if (matches(clue, field)) setPicked(undefined);
    else if (!picked) setPicked({ clue, field });
    else {
      interact(
        { kind: "link", left: picked, right: { clue, field } },
        "fields",
      );
      setPicked(undefined);
    }
  }
  const word = (lead: Lead) => (
    <button
      aria-pressed={m.lead === lead}
      onClick={() => act({ kind: "lead", lead })}
    >
      {leads[lead].word}
    </button>
  );

  return (
    <section className="sf-reconstruction">
      <h3>Документы на столе</h3>
      {!m.found.includes("handoff") && (
        <p>В журнале смены подпись Веры. Её можно найти у восточного входа.</p>
      )}
      <div className="sf-evidence-cards">
        {visible.map((id) => {
          const entry = card(id, m.normalized);
          return (
            <article
              className="sf-evidence-card"
              key={id}
              aria-label={entry.name}
            >
              <strong>{entry.name}</strong>
              <p>{entry.text}</p>
              <div className="sf-row">
                {fields.map((field) => {
                  const value = entry.fields[field];
                  return (
                    value && (
                      <button
                        key={field}
                        aria-label={
                          entry.name + ", " + fieldLabels[field] + " " + value
                        }
                        aria-pressed={matches(id, field)}
                        onClick={() => chooseField(id, field)}
                      >
                        <small>{fieldLabels[field]}</small> {value}
                      </button>
                    )
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
      <section className="sf-board" aria-label="Черновик Дани">
        <h3>Черновик Дани</h3>
        <p className="sf-draft">
          «{word("identity")} {word("event")} выпуск {word("chronology")}.»
        </p>
        <p>
          <b>Даня, на полях.</b> Какое слово здесь я пока не могу доказать?
        </p>
        {m.lead && (
          <p className="sf-success" aria-live="polite">
            {leads[m.lead].note}
          </p>
        )}
      </section>
      {visible.length > 1 && (
        <p aria-live="polite">
          {picked
            ? "Первое поле выбрано. Укажи поле в другом документе."
            : "Для связи выбери по полю в двух документах."}
        </p>
      )}
      {m.links.length > 0 && (
        <>
          {!linked(m) && (
            <button onClick={() => interact({ kind: "search" }, "fields")}>
              Найти остальные записи с этим ID
            </button>
          )}
          <ul className="sf-recon-links" aria-label="Отмеченные связи">
            {m.links.map(([left, right]) => (
              <li key={left + right}>
                {card(left, false).name} ↔ {card(right, false).name}
              </li>
            ))}
          </ul>
        </>
      )}
      {notice("fields") && <p role="status">{notice("fields")}</p>}
      <div className="sf-row" aria-label="Журналы поста">
        {reading.map(([id, label]) => (
          <button
            key={id}
            onClick={() => act({ kind: "collect", clue: id })}
            disabled={
              m.found.includes(id) &&
              (id !== "queued" || m.found.includes("nearby"))
            }
          >
            {label}
          </button>
        ))}
      </div>
      {(m.lead || m.found.includes("clockCheck")) && (
        <ClockCheck
          m={m}
          act={(action) => interact(action, "clock")}
          notice={notice("clock")}
        />
      )}
      {m.found.includes("queued") && (
        <Replay
          m={m}
          act={(action) => interact(action, "replay")}
          notice={notice("replay")}
        />
      )}
      {m.found.includes("draft") && (
        <fieldset className="sf-reason">
          <legend>Что написать о подписи в черновике?</legend>
          {(
            [
              ["account", "Указать служебную учётную запись"],
              ["vera", "Приписать действие Вере"],
            ] as const
          ).map(([claim, label]) => (
            <label key={claim}>
              <input
                type="radio"
                name="sf-claim"
                checked={m.identityClaim === claim}
                onChange={() => act({ kind: "claim", claim })}
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      {notice("summary") && <p role="status">{notice("summary")}</p>}
      {m.lead && (
        <button
          className="sf-main-button"
          onClick={() => interact({ kind: "submit" }, "summary")}
        >
          Отправить вывод Дане
        </button>
      )}
    </section>
  );
}
