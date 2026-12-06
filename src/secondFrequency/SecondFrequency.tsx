import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Desk } from "./Desk";
import { DistrictMap } from "./DistrictMap";
import { locations, type Place, type Point } from "./district";
import { originIds, origins, type Origin } from "./origins";
import {
  closingReceipt,
  clues,
  confirmedStorySkills,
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
type Window = Place | "phone" | "journal" | "pass";

function StoryDialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="sf-dialog"
      aria-labelledby="sf-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <h2 id="sf-dialog-title">{title}</h2>
        <button aria-label="Закрыть" onClick={close}>
          ✕
        </button>
      </header>
      <div className="sf-dialog-content">{children}</div>
    </dialog>
  );
}

export function StoryInvite({ stories }: { stories?: Stories }) {
  return (
    <section className="sf-invite">
      <div>
        <p className="sf-kicker">Северин · Восьмое кольцо</p>
        <h2>Вторая частота</h2>
        <p>
          Последний поезд. Северный вход закрыт, а табло ведёт людей к решётке.
        </p>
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
}: {
  stories?: Stories;
  start: () => void;
  act: Act;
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
      <header className="sf-intro">
        <div className="sf-city-silhouette" aria-hidden="true" />
        <p className="sf-kicker">CyberRank · Сюжетная RPG</p>
        <h1>
          Вторая
          <br />
          частота<span>.</span>
        </h1>
        <p>Пять происхождений · первая глава в Северине</p>
      </header>
      <section className="sf-origins" aria-label="Происхождение героя">
        {originIds.map((id) => (
          <button
            key={id}
            onClick={() => choose(id)}
            aria-pressed={id === origin}
          >
            <strong>{origins[id].place}</strong>
            <span>{origins[id].name}</span>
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

function Phone({ s, nick, act }: { s: Chapter; nick: string; act: Act }) {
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
        {messages.length > 0 && typeof speechSynthesis !== "undefined" && (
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
        {place === "north" && (
          <p>
            {s.fixed
              ? "Толпа перед решёткой рассасывается. Пассажиры поворачивают к свету восточного вестибюля."
              : "Решётка опущена. Из-за неё тянет сквозняком."}
          </p>
        )}
        {place === "east" && (
          <p>
            Дежурная подняла створку и придерживает дверь пассажирам. Корпус
            табло такой же, как с северной стороны.
          </p>
        )}
      </>
    );
  }
  if (place === "guest")
    return (
      <>
        <p>Женщина перехватывает переноску. Внутри тихо царапают дверцу.</p>
        <p>
          <b>Женщина</b> Лёха сказал ждать у открытого входа. На табло же
          написано, что здесь открыто.
        </p>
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
          <p>
            <b>Лёха</b> Я уже вижу вас из окна. Выхожу через двор. Передай,
            пусть пока держит переноску ровно.
          </p>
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
        <p>
          <b>Дежурная</b> Север закрыли по ведомости в 23:42. Я стою у
          восточного. Пока объяснишь одному, подходят трое.
        </p>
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
        Зелёные часы показывают 23:50. Рабочий телефон в ту же секунду
        показывает 23:54. Оба показания записаны в журнал.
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
          : "Я поставила бумажку у чайника. Говорю людям идти на восток, а они кивают на табло."}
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

  return (
    <>
      {s.patient ? (
        <>
          <p>
            Лёха ставит переноску на стол и прикрывает дверь, чтобы в коридоре
            стало тише. Он просит женщину рассказать, когда кот ел и как дышал в
            дороге. Потом садится на уровень переноски и ждёт, пока кот сам
            покажет морду.
          </p>
          <p>
            <b>Лёха</b>{" "}
            {s.route === "escort"
              ? `${name}, спасибо, что довёл её. Она у решётки уже продрогла.`
              : s.route === "call"
                ? `${name}, хорошо, что сразу позвонил. Она бы так и ждала у табло.`
                : `${name}, я забрал её, пока ты смотрел табло. Она всё пыталась понять, почему решётка закрыта.`}
          </p>
        </>
      ) : (
        <>
          <p>
            Красная такса над дверью отражается в мокрой переноске. Лёха снимает
            перчатки и пододвигает женщине стул.
          </p>
          <button onClick={() => void act({ kind: "patient" })}>
            {s.route === "escort"
              ? "Помочь занести переноску"
              : "Встретить пациентку у входа"}
          </button>
        </>
      )}
      {!s.interview && (
        <p>
          <b>Лёха</b> Я про отца всё думаю. Если они меня возьмут, кому он будет
          звонить, когда опять сломается кран? Ладно. Пойдём на кухню, когда
          сдашь смену.
        </p>
      )}
      {s.fixed && s.seenStreet && !s.interview && (
        <button
          className="sf-main-button"
          onClick={() => void act({ kind: "interview" })}
        >
          Зайти на кухню персонала
        </button>
      )}
      {s.interview === "rehearsal" && (
        <>
          <p>
            На кухне Лёха держит листок обеими руками. Вы успеваете повторить
            первую фразу. Когда на экране появляется врач из Миннесоты, Лёха
            убирает листок.
          </p>
          <p>
            <b>Лёха</b> I usually work the night shift. It helps when someone is
            scared and the room is quiet.
          </p>
        </>
      )}
      {s.interview === "during" && (
        <>
          <p>
            На кухне собеседование уже идёт. Лёха кивает тебе, продолжая
            говорить. Ты ставишь телефон на перевёрнутую кружку и садишься
            рядом.
          </p>
          <p>
            <b>Лёха</b> At night, when owners are afraid, I ask them to tell me
            what changed first.
          </p>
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
      {s.finished && (
        <section className="sf-finale" aria-label="Конец первой главы">
          <p className="sf-kicker">Рабочий телефон · Входящая квитанция</p>
          <pre>{closingReceipt}</pre>
          <p>
            <b>Даня</b> Ты ещё на станции?
          </p>
          <p>
            <b>{name}</b> Уже ухожу. А что?
          </p>
          <p>
            <b>Даня</b> Тогда просто запомни время. Завтра объясню.
          </p>
          <strong>Конец первой главы</strong>
        </section>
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
  const [select, setSelect] = useState(!persona?.chapter);
  const [screen, setScreen] = useState<Window>();
  const [failed, setFailed] = useState(false);
  const close = () => {
    setScreen(undefined);
    setFailed(false);
  };
  async function save(action: StoryAction) {
    const result = await act(action);
    setFailed(!result);
    return result;
  }
  async function stop(point: Point, place?: Place) {
    if ((await save({ kind: "move", point, place })) && place) setScreen(place);
  }
  if (!persona?.chapter || select)
    return (
      <OriginSelect
        stories={stories}
        start={() => setSelect(false)}
        act={save}
      />
    );
  const s = persona.chapter;
  const title =
    screen === "phone"
      ? "Даня"
      : screen === "journal"
        ? "Журнал смены"
        : screen === "pass"
          ? "Служебный пропуск"
          : screen
            ? locations[screen].name
            : "";
  const objective = s.finished
    ? "Глава пройдена"
    : s.interview
      ? "Проверь рабочий телефон"
      : s.fixed
        ? s.seenStreet
          ? "Клиника · собеседование Лёхи"
          : "Посмотри на переход после ремонта"
        : s.route
          ? "Сверь табло и источник объявления"
          : "Проверь, что происходит у северного входа";
  const skills = confirmedStorySkills(stories);
  return (
    <div className="sf-shell sf-play">
      <header className="sf-game-head">
        <div>
          <p className="sf-kicker">Северин · Восьмое кольцо</p>
          <h1>Последний поезд</h1>
        </div>
        <div className="sf-row">
          <button onClick={() => setScreen("phone")}>Телефон</button>
          <button onClick={() => setScreen("journal")}>Журнал</button>
          <button onClick={() => setScreen("pass")}>Пропуск</button>
        </div>
      </header>
      <div className="sf-objective">
        <span>{objective}</span>
        <button onClick={() => setSelect(true)}>Происхождения</button>
      </div>
      <DistrictMap chapter={s} active={!screen} onStop={stop} />
      {failed && !screen && (
        <p role="alert">Сохранение не завершилось. Повтори действие.</p>
      )}
      {screen && (
        <StoryDialog key={screen} title={title} close={close}>
          {failed && (
            <p role="alert">Сохранение не завершилось. Повтори действие.</p>
          )}
          {screen === "phone" ? (
            <Phone s={s} nick={persona.nick} act={save} />
          ) : screen === "journal" ? (
            <>
              <p className="sf-kicker">{persona.nick} · Свидетельства</p>
              {!s.steps && (
                <p>
                  Здесь появятся снимки, вывод пульта и отметки обслуживания.
                </p>
              )}
              {(Object.keys(s.evidence) as Clue[]).map((id) => (
                <details className="sf-editor" key={id}>
                  <summary>{clues[id].name}</summary>
                  <pre>{s.evidence[id]}</pre>
                </details>
              ))}
              {!!skills.size && (
                <p className="sf-success">
                  Подтверждено ·{" "}
                  {[...skills].map((id) => storyCompetencies[id]).join(" / ")}
                </p>
              )}
            </>
          ) : screen === "pass" ? (
            <div className="sf-board">
              <b>{persona.name}</b>
              <small>Ночной техник · Восьмое кольцо</small>
            </div>
          ) : (
            <PlaceScene place={screen} persona={persona} s={s} act={save} />
          )}
        </StoryDialog>
      )}
    </div>
  );
}
