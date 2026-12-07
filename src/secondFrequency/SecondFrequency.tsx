import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Desk } from "./Desk";
import { Reconstruction, SignedReport } from "./Reconstruction";
import {
  card,
  clinicReference,
  draftLine,
  squareClock,
  type Resolution,
} from "./morning";
import {
  boothDirection,
  eastDirection,
  eastNote,
  northNote,
  investigationObjective,
} from "./guidance";
import { DistrictMap } from "./DistrictMap";
import { locations, type Place, type Point } from "./district";
import { homeland, portrait } from "./paint";
import { originIds, origins, type Origin } from "./origins";
import {
  closingReceipt,
  clues,
  confirmedStorySkills,
  currentChapter,
  displayedIssue,
  storyCompetencies,
  type Chapter,
  type Clue,
  type Persona,
  type Stories,
  type StoryAction,
} from "./story";
import "./secondFrequency.css";

type Act = (action: StoryAction) => Promise<boolean>;
type Window = Place | "phone" | "pause" | "settings";

function StoryDialog({
  title,
  children,
  close,
  dock,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  dock?: "talk" | "tools";
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="sf-dialog"
      data-dock={dock}
      aria-labelledby="sf-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id="sf-dialog-title">{title}</h2>
        <button aria-label="Закрыть" onClick={close} title="Esc">
          Закрыть
        </button>
      </header>
      <div className="sf-dialog-content">{children}</div>
    </dialog>
  );
}

function DialogueLine(props: { speaker: string; text: string }) {
  return <TypedDialogue key={props.text} {...props}/>;
}

function TypedDialogue({ speaker, text }: { speaker: string; text: string }) {
  const [shown, setShown] = useState(0);
  const completed = shown >= text.length;
  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.querySelector('.sf-play[data-reduced="true"]')
    ) {
      setShown(text.length);
      return;
    }
    let frame = 0;
    const start = performance.now();
    let skip = false;
    const dialog = finish.current?.closest("dialog");
    const stop = () => { skip = true; setShown(text.length); };
    dialog?.addEventListener("sf-reveal", stop);
    const tick = (now: number) => {
      if (skip) return;
      const count = Math.min(text.length, 1 + Math.floor((now - start) / 17));
      setShown(count);
      if (count < text.length) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); dialog?.removeEventListener("sf-reveal", stop); };
  }, [text]);
  const finish = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (completed) return;
    const reveal = () => { finish.current?.closest("dialog")?.dispatchEvent(new Event("sf-reveal")); setShown(text.length); };
    const dialog = finish.current?.closest("dialog");
    if (!dialog) return;
    function key(event: KeyboardEvent) {
      if (event.key === " " && !(event.target instanceof HTMLElement &&
        event.target.closest("button, input, select, textarea"))) {
        event.preventDefault();
        reveal();
      }
    }
    dialog.addEventListener("keydown", key);
    return () => dialog.removeEventListener("keydown", key);
  }, [completed, text]);
  return <p ref={finish} className="sf-spoken-line">
    <b>{speaker}</b>{" "}
    {completed ? text : <>
      <span className="sf-spoken-layout" aria-hidden="true">{text}</span>
      <span className="sf-spoken-typing" aria-hidden="true">{text.slice(0, shown)}</span>
      <span className="sf-spoken-accessible">{text}</span>
      <button className="sf-skip-line" onClick={() => { finish.current?.closest("dialog")?.dispatchEvent(new Event("sf-reveal")); setShown(text.length); }}>Показать реплику</button>
    </>}
  </p>;
}

export function StoryInvite({ stories }: { stories?: Stories }) {
  return (
    <section className="sf-invite">
      <div>
        <h2>Вторая частота</h2>
      </div>
      <a className="sf-main-button" href="#second-frequency">
        {stories?.metro?.chapter ? "Вернуться в Северин" : "Войти в Северин"}{" "}
        <span aria-hidden="true">↗</span>
      </a>
    </section>
  );
}

function OriginSelect({
  stories,
  start,
  act,
  back,
}: {
  stories?: Stories;
  start: () => void;
  act: Act;
  back: () => void;
}) {
  const [origin, setOrigin] = useState<Origin>("metro");
  const [train, setTrain] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [response, setResponse] = useState<Chapter["response"]>();
  const [name, setName] = useState(stories?.metro?.name ?? origins.metro.name);
  const [nick, setNick] = useState(stories?.metro?.nick ?? "");
  const item = origins[origin];
  const choose = (id: Origin) => {
    setOrigin(id);
    setTrain(false);
    setResponse(undefined);
    setFeedback("");
    setName(stories?.[id]?.name ?? origins[id].name);
    setNick(stories?.[id]?.nick ?? "");
  };
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !nick.trim())
      return setFeedback("Заполни имя и никнейм.");
    if (origin === "metro" && train && response) {
      if (await act({ kind: "begin", name, nick, response })) start();
    } else if (await act({ kind: "identity", origin, name, nick })) {
      setFeedback("Персонаж сохранён.");
    }
  }
  return (
    <div className="sf-shell sf-setup">
      <header className="sf-selection-head">
        <h1>Происхождение героя</h1>
        <button onClick={back}>Назад</button>
      </header>
      <section className="sf-origins" aria-label="Происхождение героя">
        {originIds.map((id) => (
          <button
            key={id}
            onClick={() => choose(id)}
            aria-pressed={id === origin}
            data-origin={id}
          >
            <div
              className="sf-homeland"
              style={homeland(originIds.indexOf(id))}
              aria-hidden="true"
            >
              <i
                className="sf-portrait"
                style={portrait([0, 4, 5, 6, 7][originIds.indexOf(id)])}
              />
            </div>
            <strong>{origins[id].place}</strong>
            <span>{stories?.[id]?.name ?? origins[id].name}</span>
            {id !== "metro" && <small>В разработке</small>}
          </button>
        ))}
      </section>
      <section className="sf-entry">
        <p className="sf-kicker">{item.region}</p>
        <h2>{item.title}</h2>
        <p>{item.pitch}</p>
        {origin === "metro" && !train && (
          <button
            className="sf-main-button"
            onClick={() => {
              if (stories?.metro?.chapter) start();
              else setTrain(true);
            }}
          >
            {stories?.metro?.chapter
              ? "Продолжить главу"
              : "Сесть в электричку"}
          </button>
        )}
        {train && (
          <section className="sf-train" aria-label="Переписка в электричке">
            <p>
              Электричка выходит из тоннеля. В окнах напротив ещё горит свет.
              Телефон дрожит на колене.
            </p>
            <p>
              <b>Лёха</b> Напомни, как сказать «кот прекрасно перенёс
              процедуру»?
            </p>
            {!response ? (
              <div className="sf-row">
                <button onClick={() => setResponse("translation")}>
                  А что ты написал?
                </button>
                <button onClick={() => setResponse("joke")}>
                  Только не обещай коту повышение.
                </button>
              </div>
            ) : (
              <>
                <p>
                  <b>Лёха</b>{" "}
                  {response === "joke"
                    ? "Поздно. По обратному переводу он уже заведующий."
                    : "Судя по обратному переводу, кот стал заведующим отделением."}
                </p>
                <p>
                  Восьмое кольцо. Пока поезд тормозит, настрой рабочий телефон.
                </p>
              </>
            )}
          </section>
        )}
        {(origin !== "metro" || response) && (
          <form
            className="sf-identity"
            onSubmit={(event) => void submit(event)}
          >
            <label>
              Имя персонажа
              <input
                required
                maxLength={24}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="off"
              />
            </label>
            <label>
              Никнейм
              <input
                required
                maxLength={24}
                value={nick}
                onChange={(event) => setNick(event.target.value)}
                autoComplete="off"
              />
            </label>
            <button className="sf-main-button">
              {origin === "metro"
                ? "Выйти на платформу"
                : "Сохранить персонажа"}
            </button>
            {feedback && <p role="status">{feedback}</p>}
          </form>
        )}
      </section>
    </div>
  );
}

function Phone({
  s,
  nick,
  act,
  sound,
}: {
  s: Chapter;
  nick: string;
  act: Act;
  sound: boolean;
}) {
  const [attach, setAttach] = useState<Clue | "">("");
  const dialogEnd = useRef<HTMLDivElement>(null);
  const [listen, setListen] = useState(false);
  const messages = s.messages;
  useEffect(() => {
    if (messages.length)
      dialogEnd.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  function voice() {
    if (typeof speechSynthesis === "undefined" || !messages.length) return;
    const utterance = new SpeechSynthesisUtterance(
      messages.at(-1)?.reply ?? "",
    );
    utterance.lang = "ru-RU";
    setListen(true);
    utterance.onend = utterance.onerror = () => setListen(false);
    speechSynthesis.speak(utterance);
  }
  useEffect(
    () => () => {
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    },
    [],
  );
  return (
    <>
      <p className="sf-kicker">Личный чат · Даня / {nick}</p>
      {messages.length > 0 && (
        <div className="sf-thread" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i}>
              <p className="sf-sent">
                <b>{nick}</b> {m.request}
              </p>
              <p>
                <b>Даня</b> {m.reply}
              </p>
            </div>
          ))}
          <div ref={dialogEnd} />
        </div>
      )}
      <div className="sf-row">
        <button onClick={() => void act({ kind: "hint", level: "where" })}>
          Дань, куда смотреть?
        </button>
        <button onClick={() => void act({ kind: "hint", level: "stuck" })}>
          Я совсем застрял
        </button>
        {messages.length > 0 &&
          sound &&
          typeof speechSynthesis !== "undefined" && (
            <button disabled={listen} onClick={voice}>
              Прослушать ответ
            </button>
          )}
      </div>
      <div className="sf-attach">
        <label>
          Приложить свидетельство
          <select
            value={attach}
            onChange={(event) => setAttach(event.target.value as Clue | "")}
          >
            <option value="">Выбери запись из журнала</option>
            {(Object.keys(s.evidence) as Clue[]).map((id) => (
              <option key={id} value={id}>
                {clues[id].name}
              </option>
            ))}
          </select>
        </label>
        <button
          disabled={!attach}
          onClick={() => {
            if (attach)
              void act({ kind: "hint", level: "attach", clue: attach });
          }}
        >
          Вот что я нашёл
        </button>
      </div>
    </>
  );
}

function PlaceScene({
  place,
  persona,
  s,
  act,
}: {
  place: Place;
  persona: Persona;
  s: Chapter;
  act: Act;
}) {
  const { name, nick } = persona;
  if (s.morning) {
    const resolve = (action: Resolution) =>
      void act({ kind: "morningResolution", action });
    if (place === "postDesk")
      return (
        <Reconstruction
          m={s.morning}
          act={(action) => void act({ kind: "morningAction", action })}
          resolve={resolve}
        />
      );
    if (place === "guard" && s.morning.accepted)
      return <SignedReport m={s.morning} resolve={resolve} atVera />;
    if (place === "guard")
      return (
        <>
          <DialogueLine speaker="Вера" text="Спрашивают, почему я отправила 219-й после смены. Я набрала его ещё до ухода. Вот акт: в 23:54 я уже сдала пост."/>
          <p>{card("handoff", false).text}</p>
          <p>
            Пост за боковой лестницей у синей восьмёрки. Акт передачи у тебя,
            сравни его с журналом.
          </p>
        </>
      );
    if (place === "morningFriend")
      return (
        <>
          <DialogueLine speaker="Лёха" text="Позвали на второй разговор. Видимо, мой английский отправили на повторный осмотр."/>
          <p>
            Лёха протягивает чай и вчерашний снимок, где за его спиной видны
            зелёные часы.
          </p>
          <figure className="sf-clock-photo">
            <img
              src={import.meta.env.BASE_URL + "severin/clock-photo.png"}
              alt={`Вечерний снимок зелёных часов на площади. Стрелки показывают ${squareClock}.`}
            />
            <figcaption>{card("photo", false).text}</figcaption>
          </figure>
          <p>
            <b>Лёха.</b> Я тебе площадь сфотографировал. Компьютер в кадр не
            влез.
          </p>
        </>
      );
    return (
      <p>
        Киоск открывается. Продавщица сгребает мокрый снег. При дневном свете
        видно боковую лестницу на пост.
      </p>
    );
  }
  if (place === "north" || place === "east") {
    const issue = displayedIssue(s, place);
    return (
      <>
        <div className="sf-board">
          <b>{issue?.text ?? "Связь с источником потеряна"}</b>
          {issue && (
            <small>
              выпуск {issue.number} · {issue.time}
            </small>
          )}
        </div>
        {s.fixed ? (
          <p>
            Пассажиры поворачивают к свету восточного вестибюля. У решётки
            свободно.
          </p>
        ) : s.evidence.gate && s.evidence.east ? (
          <>
            <div className="sf-edition-notes">
              <span>{northNote}</span>
              <span>{eastNote}</span>
            </div>
            <p>
              <b>{name}</b> На севере остался старый выпуск. Откуда панель его
              берёт?
            </p>
          </>
        ) : place === "north" ? (
          <>
            <p>Решётка опущена. Из-за неё тянет сквозняком.</p>
            <DialogueLine speaker="Дежурная, из-под эстакады" text={eastDirection}/>
          </>
        ) : (
          <DialogueLine speaker="Дежурная" text="На севере ещё очередь? Я же видела, как опустили решётку."/>
        )}
      </>
    );
  }
  if (place === "guest")
    return (
      <>
        <p>Женщина перехватывает переноску. Внутри тихо царапают дверцу.</p>
        <DialogueLine speaker="Женщина" text="Извините, тут же написано «открыто». А почему тогда решётка опущена?"/>
        {!s.route && (
          <div className="sf-row">
            <button
              onClick={() => void act({ kind: "choose", route: "escort" })}
            >
              Провожу вас к клинике
            </button>
            <button onClick={() => void act({ kind: "choose", route: "call" })}>
              Позвоню Лёхе
            </button>
            <button
              onClick={() => void act({ kind: "choose", route: "investigate" })}
            >
              Сначала проверю табло
            </button>
          </div>
        )}
        {s.route === "escort" && (
          <p>
            Она застёгивает пальто и берёт переноску обеими руками. Идите через
            площадь к красной таксе.
          </p>
        )}
        {s.route === "call" && (
          <DialogueLine speaker="Лёха" text="Вижу вас. Сейчас выйду через двор. Скажи ей, пусть держит переноску ровно."/>
        )}
        {s.route === "investigate" && (
          <p>
            Лёха выходит из клиники и забирает переноску. Женщина идёт за ним.
          </p>
        )}
      </>
    );
  if (place === "guard")
    return (
      <>
        <DialogueLine speaker="Дежурная" text="Север закрыли в 23:42. Я всех отправляю на восток. Одному объяснишь — ещё трое подходят."/>
        {s.evidence.gate && s.evidence.east && !s.fixed && (
          <DialogueLine speaker="Дежурная" text={boothDirection}/>
        )}
        {s.redirected ? (
          <p>
            Пассажиры сворачивают на восток. Дежурная показывает фото сервисной
            наклейки на контроллере.
          </p>
        ) : (
          <button onClick={() => void act({ kind: "redirect" })}>
            Помочь перенаправить пассажиров
          </button>
        )}
      </>
    );
  if (place === "clock")
    return (
      <p>
        Зелёные часы показывают {squareClock}. Телефон по часам клиники в ту же
        секунду показывает {clinicReference}. Оба показания записаны в журнал.
      </p>
    );
  if (place === "arch")
    return (
      <p>
        Под аркой сухо. На стене ещё видны мерки роста, которые вы с Лёхой
        чертили ключом от подъезда. Он тогда встал на две ступеньки и требовал
        считать честно.
      </p>
    );
  if (place === "kiosk")
    return (
      <p>
        <b>Продавщица</b>{" "}
        {s.fixed
          ? "Наконец-то. А то я за вечер раз сорок объяснила. Смотри, уже пошли куда надо."
          : s.evidence.gate && s.evidence.east
            ? "Техник каждый вечер берёт чай. Будка у северного входа, дверь со двора."
            : "К открытому входу прямо мимо моего окна, дальше под эстакадой. Смотрите на указатель."}
      </p>
    );
  if (place === "booth")
    return (
      <>
        <details className="sf-editor">
          <summary>Чек обслуживания</summary>
          <p>На обороте: «Север — временный профиль до замены контроллера».</p>
        </details>
        <Desk chapter={s} nick={nick} act={act} />
      </>
    );

  if (place === "clinic")
    return (
      <>
        <DialogueLine speaker="Лёха" text={s.heldDoor
            ? s.route === "escort"
              ? `${name}, спасибо, что довёл её. Она у решётки уже продрогла.`
              : s.route === "call"
                ? `${name}, хорошо, что сразу позвонил.`
                : `${name}, я её встретил у решётки. Кот уже в тепле.`
            : s.route === "escort"
              ? `${name}, подержи дверь. Только открывай пошире, а то мы с котом застрянем.`
              : `${name}, подержи, пожалуйста. Только дверь. Кота я как-нибудь сам.`}/>
        {s.heldDoor &&
          (s.fixed ? (
            <DialogueLine speaker="Лёха" text={s.interview
              ? "У решётки наконец пусто. Пойдём на кухню, поговорим."
              : "У решётки наконец пусто. Если освободился, загляни на кухню."}/>
          ) : s.evidence.gate && s.evidence.east ? (
            <DialogueLine speaker="Лёха" text="Погоди. На востоке одно, а у решётки другое? Спроси в будке у северного входа. Заходи со двора, там служебная дверь."/>
          ) : (
            <>
              <DialogueLine speaker="Женщина" text="Спасибо вам. Сестра только что звонила. С востока она зашла без проблем. Там и на табло написано, куда идти."/>
              <DialogueLine speaker="Лёха" text="Знаешь киоск с чаем? Вот за ним восточный вход. Я тут закончу и буду на кухне. Загляни после смены."/>
            </>
          ))}
      </>
    );
  return (
    <>
      {!s.interview && (
        <button
          className="sf-main-button"
          onClick={() => void act({ kind: "interview" })}
        >
          Помочь с собеседованием
        </button>
      )}
      {s.interview === "rehearsal" && (
        <>
          <p>
            На кухне Лёха держит листок обеими руками. Вы успеваете повторить
            первую фразу. Когда на экране появляется врач из Миннесоты, Лёха
            убирает листок.
          </p>
          <DialogueLine speaker="Лёха" text="I usually work the night shift. It helps when someone is scared and the room is quiet."/>
        </>
      )}
      {s.interview === "during" && (
        <>
          <p>
            На кухне собеседование уже идёт. Лёха кивает тебе, продолжая
            говорить. Ты ставишь телефон на перевёрнутую кружку и садишься
            рядом.
          </p>
          <DialogueLine speaker="Лёха" text="At night, when owners are afraid, I ask them to tell me what changed first."/>
        </>
      )}
      {s.interview && !s.finished && (
        <button
          className="sf-main-button"
          onClick={() => void act({ kind: "finish" })}
        >
          Перед уходом проверить рабочий телефон
        </button>
      )}
      {s.finished && <Receipt s={s} name={name} act={act} />}
    </>
  );
}

function Receipt({ s, name, act }: { s: Chapter; name: string; act: Act }) {
  return (
    <section className="sf-finale" aria-label="Квитанция выпуска 219">
      <p className="sf-kicker">Рабочий телефон · Входящая квитанция</p>
      <pre>{closingReceipt}</pre>
      <div className="sf-row">
        <button onClick={() => void act({ kind: "receiptCompare" })}>
          Сравнить с вечерним выпуском
        </button>
        <button onClick={() => void act({ kind: "receiptSend" })}>
          Переслать Дане
        </button>
      </div>
      {s.receiptCompared && (
        <p>
          Контрольная проверка · Север 218 · Восток 218. В квитанции указан 219.
        </p>
      )}
      {s.receiptSent && (
        <>
          <p>
            <b>{name}</b> Смотри, пришла квитанция. 23:58 — время чего именно?
          </p>
          <p>
            <b>Даня</b> Хороший вопрос. Квитанция сама по себе не говорит, кто
            был за терминалом. Давай проверим утром.
          </p>
        </>
      )}
      <strong>Конец первой главы</strong>
      {(s.receiptCompared || s.receiptSent || s.receiptSent === undefined) && (
        <button
          className="sf-main-button"
          onClick={() => void act({ kind: "morningStart" })}
        >
          Следующее утро · Четыре минуты
        </button>
      )}
    </section>
  );
}
function MorningPhone({ s, act }: { s: Chapter; act: Act }) {
  const m = s.morning!;
  if (m.accepted)
    return (
      <SignedReport
        m={m}
        resolve={(action) => void act({ kind: "morningResolution", action })}
      />
    );
  return (
    <>
      <p>
        <b>Даня</b> В утренней сводке у меня «{draftLine}» Руководитель ждёт.
        Отметь на столе, что мне ещё надо проверить.
      </p>
      {m.found.includes("receipt") ? (
        <pre>{closingReceipt}</pre>
      ) : (
        <button onClick={() => void act({ kind: "morningReceipt" })}>
          Изучить квитанцию 219
        </button>
      )}
      <p>
        У Веры акт передачи смены. Журналы на старом посту, лестница у синей
        восьмёрки.
      </p>
    </>
  );
}
type Options = { sound: boolean; reduced: boolean; overview: boolean };
const optionKey = "cyberrank.severin.options.v2";
function readOptions(): Options {
  const base = {
    sound: false,
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    overview: false,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(optionKey) ?? "null");
    return saved
      ? {
          sound: typeof saved.sound === "boolean" ? saved.sound : base.sound,
          reduced:
            typeof saved.reduced === "boolean" ? saved.reduced : base.reduced,
          overview:
            typeof saved.overview === "boolean"
              ? saved.overview
              : base.overview,
        }
      : base;
  } catch {
    return base;
  }
}
function Settings({
  options,
  change,
}: {
  options: Options;
  change: (key: keyof Options) => void;
}) {
  const entries = [
    ["sound", "Звук"],
    ["reduced", "Уменьшить движение"],
    ["overview", "Обзор квартала"],
  ] as const;
  return (
    <div className="sf-options">
      {entries.map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={options[key]}
            onChange={() => change(key)}
          />
          {label}
        </label>
      ))}
      <p>
        WASD или стрелки · ходьба. E · действие. Можно указать точку мышью или
        касанием.
      </p>
    </div>
  );
}
function GamePhone({
  s,
  persona,
  act,
  sound,
}: {
  s: Chapter;
  persona: Persona;
  act: Act;
  sound: boolean;
}) {
  const [tab, setTab] = useState<"chat" | "journal" | "pass">("chat");
  return (
    <>
      <nav className="sf-row sf-phone-tabs" aria-label="Разделы телефона">
        <button aria-pressed={tab === "chat"} onClick={() => setTab("chat")}>
          Даня
        </button>
        <button
          aria-pressed={tab === "journal"}
          onClick={() => setTab("journal")}
        >
          Журнал
        </button>
        <button aria-pressed={tab === "pass"} onClick={() => setTab("pass")}>
          Пропуск
        </button>
      </nav>
      {tab === "chat" ? (
        <Phone s={s} nick={persona.nick} act={act} sound={sound} />
      ) : tab === "pass" ? (
        <div className="sf-board">
          <b>{persona.name}</b>
          <small>Ночной техник · Восьмое кольцо</small>
        </div>
      ) : (
        <>
          <p className="sf-kicker">{persona.nick} · Свидетельства</p>
          {!s.steps && (
            <p>Здесь появятся снимки, вывод пульта и отметки обслуживания.</p>
          )}
          {(Object.keys(s.evidence) as Clue[]).map((id) => (
            <details className="sf-editor" key={id}>
              <summary>{clues[id].name}</summary>
              <pre>{s.evidence[id]}</pre>
            </details>
          ))}
          {s.fixed && (
            <p className="sf-success">
              Подтверждено ·{" "}
              {[...confirmedStorySkills({ metro: persona })]
                .map((id) => storyCompetencies[id])
                .join(" / ")}
            </p>
          )}
        </>
      )}
    </>
  );
}
export function SecondFrequency({
  stories,
  act,
}: {
  stories?: Stories;
  act: Act;
}) {
  const persona = stories?.metro;
  const [mode, setMode] = useState<"title" | "select" | "play">("title");
  const [screen, setScreen] = useState<Window>();
  const [failed, setFailed] = useState(false);
  const [options, setOptions] = useState(readOptions);
  const checkpoint = useRef<(() => Promise<void>) | null>(null);
  function choice(key: keyof Options) {
    setOptions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(optionKey, JSON.stringify(next));
      } catch {
        /* Storage is optional for display preferences. */
      }
      return next;
    });
  }
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!note || screen) return;
    const timer = window.setTimeout(() => setNote(""), 5200);
    return () => window.clearTimeout(timer);
  }, [note, screen]);
  const close = () => {
    setScreen(undefined);
    setFailed(false);
  };
  async function save(action: StoryAction) {
    const result = await act(action);
    if (result && action.kind === "morningStart") setScreen("phone");
    if (result && action.kind === "morningResolution") {
      if (action.action === "call") setScreen("phone");
      if (action.action === "visit" && screen !== "guard") setScreen(undefined);
    }
    setFailed(!result);
    return result;
  }
  async function stop(point: Point, place?: Place) {
    if (!(await save({ kind: "move", point, place })) || !place) return;
    if (
      place === "north" &&
      !persona?.chapter?.fixed &&
      !persona?.chapter?.evidence.gate
    ) {
      setNote(
        persona?.chapter?.evidence.east
          ? `${northNote} / ${eastNote}`
          : northNote,
      );
    }
    if (
      place === "east" &&
      !persona?.chapter?.fixed &&
      !persona?.chapter?.evidence.east
    ) {
      setNote(
        persona?.chapter?.evidence.gate
          ? `${northNote} / ${eastNote}`
          : eastNote,
      );
    }
    if (
      [
        "clinicDoor",
        "boothDoor",
        "officeExit",
        "receptionExit",
        "postDoor",
        "postExit",
        "swing",
      ].includes(place)
    ) {
      if ((await save({ kind: "door", place })) && place === "swing")
        setScreen("clinic");
      return;
    }
    setScreen(place);
  }
  async function panel(id: Window) {
    setScreen(id);
    await checkpoint.current?.();
  }
  async function exit() {
    await checkpoint.current?.();
    location.hash = "academy/rooms";
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        mode === "play" &&
        !screen
      )
        setScreen("pause");
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [mode, screen]);
  if (mode === "select")
    return (
      <OriginSelect
        stories={stories}
        start={() => setMode("play")}
        act={save}
        back={() => setMode("title")}
      />
    );
  if (mode === "title" || !persona?.chapter)
    return (
      <div className="sf-shell sf-title-menu">
        <DistrictMap {...options} active={false} />
        <div className="sf-title-copy">
          <a href="#academy/rooms">← В CyberRank</a>
          <h1>
            Вторая
            <br />
            частота<span>.</span>
          </h1>
          <p>Последний поезд</p>
          <button
            className="sf-main-button"
            onClick={() => setMode(persona?.chapter ? "play" : "select")}
          >
            {persona?.chapter
              ? "Продолжить — Северин, Восьмое кольцо"
              : "Начать историю"}
          </button>
          <button onClick={() => setScreen("settings")}>Настройки</button>
        </div>
        {screen === "settings" && (
          <StoryDialog title="Настройки" close={close}>
            <Settings options={options} change={choice} />
          </StoryDialog>
        )}
      </div>
    );
  const s = currentChapter(persona.chapter);
  const names = {
    phone: "Рабочий телефон",
    pause: "Пауза",
    settings: "Настройки",
  };
  const title = screen
    ? screen === "phone" || screen === "pause" || screen === "settings"
      ? names[screen]
      : locations[screen].name
    : "";
  const objective = investigationObjective(s);
  const dock =
    screen === "booth" || screen === "postDesk" || screen === "phone"
      ? "tools"
      : screen && screen !== "pause" && screen !== "settings"
        ? "talk"
        : undefined;
  return (
    <div
      className="sf-shell sf-play"
      data-reduced={options.reduced}
    >
      <div className="sf-world">
        <DistrictMap
          chapter={s}
          active={!screen}
          {...options}
          onStop={stop}
          checkpoint={checkpoint}
        />
        <div className="sf-hud">
          <span aria-live="polite" data-testid="sf-objective">
            {objective}
          </span>
          <div className="sf-row">
            <button
              aria-pressed={options.overview}
              onClick={() => choice("overview")}
            >
              {options.overview ? "Приблизить" : "Отдалить"}
            </button>
            <button onClick={() => void panel("phone")}>Телефон</button>
            <button onClick={() => void panel("pause")}>Пауза</button>
          </div>
        </div>
        {note && !screen && (
          <div className="sf-field-note" role="status">
            В блокноте: {note}
          </div>
        )}
        {failed && !screen && (
          <p className="sf-map-error" role="alert">
            Сохранение не завершилось. Повтори действие.
          </p>
        )}
      </div>
      {screen && (
        <StoryDialog key={screen} title={title} close={close} dock={dock}>
          {failed && (
            <p role="alert">Сохранение не завершилось. Повтори действие.</p>
          )}
          {screen === "phone" ? (
            s.morning ? (
              <MorningPhone s={s} act={save} />
            ) : s.finished ? (
              <Receipt s={s} name={persona.name} act={save} />
            ) : (
              <GamePhone
                s={s}
                persona={persona}
                act={save}
                sound={options.sound}
              />
            )
          ) : screen === "settings" ? (
            <Settings options={options} change={choice} />
          ) : screen === "pause" ? (
            <div className="sf-row">
              <button onClick={close}>Продолжить</button>
              <button onClick={() => setScreen("settings")}>Настройки</button>
              <button
                onClick={() => {
                  close();
                  setMode("select");
                }}
              >
                Происхождения
              </button>
              <button onClick={() => void exit()}>В CyberRank</button>
            </div>
          ) : (
            <PlaceScene place={screen} persona={persona} s={s} act={save} />
          )}
        </StoryDialog>
      )}
    </div>
  );
}
