import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  RotateCcw,
  CircleCheck,
  FlaskConical,
  UserRound,
  BookOpen,
  Globe2,
  Code2,
  ShieldCheck,
  Network,
  Terminal,
  ScanEye,
  Database,
  Bell,
  GitFork,
} from "lucide-react";
import { units } from "./content";
import { experiments } from "./Experiments";
import { challenge, firstRun, limit, updateRun, type Run } from "./challenge";
import { advance } from "./progress";
import { ratings, type Profile } from "../model";
import { courseRooms } from "../courseRooms";
import { appLessons, tracks } from "../course";
import { directions } from "../directions";
import { frames, frameFor } from "../collection";
import { Room } from "./Room";
import { Reader, Shelf } from "./reading/Reader";
import {
  titles,
  topics,
  tools,
  isRoom,
  route as practiceRoute,
} from "./roomPractice";
import { Topic } from "./Topic";
import "./studio.css";
import "./spring.css";

const link = (i: number, step: number) =>
  "#studio/" + units[i].id + "/" + ((step % 3) + 1);
const number = (i: number) => String(i + 1).padStart(2, "0");
const icons = {
  NET: Network,
  SYS: Terminal,
  DEF: ShieldCheck,
  WEB: Globe2,
  DEV: Code2,
  OFF: ScanEye,
};
const rooms = [
  {
    id: "start",
    title: "Путь запроса",
    goal: "Проследи путь от первого пакета до загрузки страницы.",
    topics: units.map((u) => "start/" + u.id),
  },
  ...courseRooms,
];
function Player({ p }: { p: Profile }) {
  const r = ratings(p),
    frame = frameFor(r.ovr);
  return (
    <a
      className="pearl"
      href="#studio/player"
      aria-label={"Мой персонаж · " + r.ovr + " OVR"}
      style={{ borderColor: frame.color }}
      onPointerMove={(e) => {
        const el = e.currentTarget,
          rect = el.getBoundingClientRect();
        el.style.transform = `perspective(850px) rotateY(${((e.clientX - rect.left) / rect.width - 0.5) * 12}deg) rotateX(${(0.5 - (e.clientY - rect.top) / rect.height) * 10}deg)`;
      }}
      onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
    >
      <div className="pearl-face">
        <small>OVR</small>
        <strong>{r.ovr}</strong>
        <b>{p.name || "Рекрут"}</b>
        {directions.map((t) => {
          const Icon = icons[t];
          return (
            <div key={t} title={tracks[t]}>
              <Icon />
              {t}
              <span>{r.values[t]}</span>
            </div>
          );
        })}
        <em>{frame.name}</em>
      </div>
    </a>
  );
}
function RecordBook({ p }: { p: Profile }) {
  const r = ratings(p);
  const next = frames.find((f) => f.min > r.ovr);
  return (
    <main className="cr-home cr-lesson">
      <div className="profile-sheet">
        <div>
          <h1>{p.name || "Рекрут"}</h1>
          <p>
            Прогресс · {r.xp} XP · Уровень {r.level}
          </p>
          <h2>
            {next
              ? "До " + next.name + " ещё " + (next.min - r.ovr) + " OVR"
              : "Открыты все рамки"}
          </h2>
          {directions.map((track) => (
            <div key={track} className="rating-line">
              <span>{tracks[track]}</span>
              <i>
                <span style={{ width: r.values[track] + "%" }} />
              </i>
              <b>{r.values[track]}</b>
            </div>
          ))}
          <div className="extras">
            <a href="#studio">К обучению →</a>
            <a href="#character">Позывной, рамки и экспорт →</a>
          </div>
        </div>
        <Player p={p} />
      </div>
      <p>
        Один урок даёт до 35 XP. За разбор ты получаешь 5 XP, за эксперимент 10,
        за задачу 20. За каждые 100 XP открывается новый уровень.
      </p>
      <p>
        XP за шаги и закрытые контракты повышают уровень. OVR и характеристики
        зависят от зачётов, проверенной практики и успешных повторных проверок.
      </p>
      {r.limit && (
        <p>
          Для перехода выше {r.limit.cap} OVR осталось выполнить практикумов —{" "}
          {r.limit.practiceLeft}, дважды успешно повторить тем —{" "}
          {r.limit.retentionLeft}.
        </p>
      )}
    </main>
  );
}
type Props = {
  route: string;
  p: Profile;
  commit: (change: (p: Profile) => Profile) => Promise<boolean>;
};
const labIcons = {
  office: Network,
  shell: Terminal,
  requests: Globe2,
  streams: GitFork,
  queries: Database,
  signals: Bell,
  audit: ScanEye,
};
function Practice({ p }: { p: Profile }) {
  const count = (id: (typeof practiceRoute)[number]) =>
    p.roomPractice?.[id] ?? 0;
  const completed = practiceRoute.reduce((sum, id) => sum + count(id), 0);
  const total = practiceRoute.reduce((sum, id) => sum + topics[id].length, 0);
  return (
    <section className="rr-practice" aria-label="Практические комнаты">
      <div className="cr-heading">
        <h2>Практические комнаты</h2>
        <span>
          {completed} из {total} тем
        </span>
      </div>
      <p>
        Почему застряла печать? Проследи путь документа от ноутбука до принтера.
        В каждой теме сразу попробуешь то, что изучил.
      </p>
      <div className="rr-links">
        {practiceRoute.map((key, i) => {
          const Icon = labIcons[key],
            n = count(key),
            size = topics[key].length;
          return (
            <a
              key={key}
              href={"#studio/" + key}
              className={key === "audit" ? "rx-finale" : undefined}
            >
              <Icon />
              <span>
                <small>
                  0{i + 1} · {tools[key]} · {n} из {size}
                </small>
                <b>{titles[key]}</b>
              </span>
              {key === "audit" && <small>HTTP · Linux · SQL</small>}
              {n === size ? <CircleCheck /> : <ArrowRight />}
            </a>
          );
        })}
      </div>
    </section>
  );
}
export function Studio({ route, p, commit }: Props) {
  const [prefix, id, s] = route.split("/");
  const theory = prefix === "studio" && id === "theory";
  const roomId = prefix === "studio" && isRoom(id) ? id : undefined;
  const index = units.findIndex((u) => u.id === id);
  const lesson =
    prefix === "learn" ? appLessons.find((l) => l.id === id) : undefined;
  const step = ["1", "2", "3"].indexOf(s);
  const active = step >= 0 && (!!lesson || index >= 0);
  const scores = p.study ?? {};
  const key = lesson ? id : "start/" + id;
  const current = rooms.find((room) => room.topics.includes(key)) ?? rooms[0];
  const selected =
    rooms.find((room) => room.id === id) ??
    rooms.find((room) => room.topics.some((t) => scores[t] && scores[t] < 3)) ??
    rooms[0];
  const back = current === rooms[0] ? "#studio" : "#studio/" + current.id;
  const r = ratings(p);
  const [reward, setReward] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    if (!reward) return;
    const t = setTimeout(() => setReward(""), 2900);
    return () => clearTimeout(t);
  }, [reward]);
  const run = p.introRuns?.[id] ?? firstRun;
  async function apply(change: (p: Profile) => Profile) {
    if (lock.current) return false;
    lock.current = true;
    let accepted = false;
    const ok = await commit((latest) => {
      const updated = change(latest);
      accepted = updated !== latest;
      return updated;
    });
    lock.current = false;
    if (ok && accepted && (scores[key] ?? 0) === step) {
      const after = ratings(change(p));
      if (after.xp > r.xp)
        setReward(
          "Прогресс · +" +
            (after.xp - r.xp) +
            " XP" +
            (after.level > r.level ? "  ·  Уровень " + after.level : ""),
        );
    }
    return ok && accepted;
  }
  function save() {
    if (!lesson && step === 1 && run.misses === limit)
      return apply((latest) =>
        updateRun(latest, id, run.variant, "experiment"),
      );
    if ((scores[key] ?? 0) > step) return Promise.resolve(true);
    return apply((latest) => advance(latest, key, step + 1));
  }
  const done = selected.topics.filter((t) => scores[t] === 3).length;
  const focus =
    selected.topics.find((t) => scores[t] && scores[t] < 3) ??
    selected.topics.find((t) => scores[t] !== 3);
  function href(t: string) {
    return t.startsWith("start/")
      ? link(
          units.findIndex((u) => "start/" + u.id === t),
          scores[t] ?? 0,
        )
      : "#learn/" + t + "/" + (((scores[t] ?? 0) % 3) + 1);
  }
  const nextRoom = rooms[rooms.indexOf(selected) + 1];
  const next = focus
    ? href(focus)
    : nextRoom
      ? "#studio/" + nextRoom.id
      : "#character";
  return (
    <div className="cr">
      <div className="cr-top">
        <div>
          <a className="cr-brand" href="#studio">
            <span aria-hidden="true">✿</span>CyberRank
          </a>
          {theory || roomId || active || id === "player" ? (
            <a href={back}>
              <ArrowLeft />К урокам
            </a>
          ) : (
            <>
              <a
                className="cr-tab"
                href="#studio"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById("program")?.scrollIntoView();
                }}
              >
                Обучение
              </a>
              <a href="#labs">Лаборатории</a>
              <a href="#home">Все разделы</a>
            </>
          )}
          <a className="pentest-link" href="#pentest">
            Пентест
          </a>
          <a className="game-link" href="#game">
            Игра · Ночной тариф
          </a>
          <a className="cr-level" href="#studio/player">
            <UserRound />
            Уровень {r.level}
            <i>
              <span style={{ width: (r.xp % 100) + "%" }} />
            </i>
            <small>Прогресс · {r.xp % 100} / 100 XP</small>
          </a>
        </div>
      </div>
      {reward && (
        <div aria-live="polite" className="reward" key={reward}>
          {reward}
        </div>
      )}
      {theory ? (
        <Reader id={s} key={s ?? "index"} p={p} commit={commit} />
      ) : roomId ? (
        <Room
          key={roomId}
          room={roomId}
          progress={p.roomPractice ?? {}}
          save={(n) =>
            commit((latest) => {
              if ((latest.roomPractice?.[roomId] ?? 0) !== n - 1) return latest;
              return {
                ...latest,
                roomPractice: { ...latest.roomPractice, [roomId]: n },
              };
            })
          }
        />
      ) : id === "player" ? (
        <RecordBook p={p} />
      ) : active ? (
        lesson ? (
          <Topic key={route} lesson={lesson} step={step} p={p} save={save} />
        ) : (
          <Lesson
            key={route}
            index={index}
            step={step}
            save={save}
            run={run}
            submit={(input) =>
              apply((latest) =>
                updateRun(
                  latest,
                  id,
                  run.variant,
                  input === undefined ? "retry" : "answer",
                  input,
                ),
              )
            }
            unlocked={scores[key] ?? 0}
          />
        )
      ) : (
        <main className="spring">
          <div className="garden">
            <div className="garden-inner">
              <div key={selected.id} className="garden-copy">
                <h1 className={selected.title.length > 16 ? "long" : ""}>
                  {selected.title}
                </h1>
                <p>{selected.goal}</p>
                <a className="cr-action" href={next}>
                  {focus
                    ? done || scores[focus]
                      ? "Продолжить"
                      : "Начать обучение"
                    : nextRoom
                      ? "Следующая комната"
                      : "Мой персонаж"}
                  <ArrowRight />
                </a>
              </div>
              {[1, 2, 3, 4, 5].map((i) => (
                <i
                  key={i}
                  className="petal"
                  style={{
                    left: 35 + i * 8 + "%",
                    animationDelay: -i * 2.7 + "s",
                  }}
                />
              ))}
              <Player p={p} />
            </div>
          </div>
          <div className="program" id="program">
            <Shelf p={p} />
            <Practice p={p} />
            <div className="cr-heading">
              <h2>Программа курса</h2>
              <span>
                {done} из {selected.topics.length} пройдено
              </span>
            </div>
            <div className="syllabus">
              <div className="rooms">
                {rooms.map((room, i) => (
                  <a
                    key={room.id}
                    aria-current={selected === room ? "page" : undefined}
                    href={"#studio/" + room.id}
                    ref={(el) => {
                      if (el && selected === room) {
                        const box = el.parentElement!;
                        box.scrollTop = el.offsetTop - 60;
                        box.scrollLeft = el.offsetLeft - 30;
                      }
                    }}
                  >
                    <span>{String(i).padStart(2, "0")}</span>
                    {room.title}
                    {room.topics.every((t) => scores[t] === 3) && <Check />}
                  </a>
                ))}
              </div>
              <div key={selected.id} className="topics">
                {selected.topics.map((t, i) => {
                  const unit = units.find((u) => "start/" + u.id === t),
                    lesson = appLessons.find((l) => l.id === t);
                  const Icon =
                    unit?.icon ?? (lesson ? icons[lesson.track] : BookOpen);
                  return (
                    <a
                      key={t}
                      href={href(t)}
                      style={{ animationDelay: i * 45 + "ms" }}
                    >
                      <span className="ring">
                        <Icon />
                      </span>
                      <div className="cr-title">
                        <b>{unit?.title ?? lesson?.title}</b>
                        <small>
                          {unit?.subtitle ?? (lesson && tracks[lesson.track])}
                        </small>
                      </div>
                      <span className="cr-status">
                        {scores[t] === 3 ? (
                          <>
                            <CircleCheck />
                            Пройдено
                          </>
                        ) : scores[t] ? (
                          "Шаг " + (scores[t] + 1) + " из 3"
                        ) : (
                          "Прогресс · 35 XP"
                        )}
                      </span>
                      <ArrowRight />
                    </a>
                  );
                })}
                <div className="extras">
                  {selected === rooms[0] ? (
                    <a href="#labs/web-gateway-trace">
                      Разобрать сбой в лаборатории →
                    </a>
                  ) : (
                    <a href={"#academy/" + selected.id + "/labs"}>
                      Лаборатории комнаты →
                    </a>
                  )}
                  <a href="#academy/rooms">Академия и экзамены →</a>
                </div>
                <details>
                  <summary>Прогресс и рейтинг</summary>
                  <p>
                    Разбор даёт 5 XP, эксперимент ещё 10, задача ещё 20. За
                    каждые 100 XP ты получаешь уровень. Очки за шаг начисляются
                    один раз.
                  </p>
                  <p>
                    XP не влияют на OVR. Для роста рейтинга нужны зачёты,
                    проверенная практика и успешные повторные проверки. Рамки
                    открываются при 20, 40, 55, 75 и 90 OVR.
                  </p>
                </details>
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
function Lesson({
  index,
  step,
  save,
  unlocked,
  run,
  submit,
}: {
  index: number;
  step: number;
  save: () => Promise<boolean>;
  run: Run;
  submit: (input?: string) => Promise<boolean>;
  unlocked: number;
}) {
  const [passed, setPassed] = useState(false),
    [input, setInput] = useState(""),
    [attempt, setAttempt] = useState(0);
  const unit = units[index],
    Experiment = experiments[index];
  const last = step === 2;
  const question = challenge(unit.id, run.variant);
  const [title, body, task] = last
    ? [question.title, question.body, question.task]
    : unit.steps[step];
  const locked = run.misses === limit;
  async function answer(value: string) {
    if (passed || run.waiting) return;
    setInput(value);
    if (await submit(value)) setPassed(value.trim() === question.answer);
  }
  const next = last
    ? index === units.length - 1
      ? "#studio"
      : link(index + 1, 0)
    : link(index, step + 1);
  async function pass() {
    if (!passed && (await save())) setPassed(true);
  }
  if (step > unlocked)
    return (
      <main className="cr-home">
        <a className="cr-action" href={link(index, unlocked)}>
          Перейти к текущему шагу <ArrowRight />
        </a>
      </main>
    );
  return (
    <main className="cr-home cr-lesson">
      <div className="cr-kicker">Урок {number(index)} / 05</div>
      <h1>{unit.title}</h1>
      <div className="cr-steps">
        {["Наблюдение", "Эксперимент", "Задача"].map((label, i) => (
          <div
            key={i}
            aria-current={step === i ? "step" : undefined}
            className={step >= i ? "active" : ""}
          >
            {i < step ? <Check /> : number(i)} {label}
          </div>
        ))}
      </div>
      <div className="cr-split">
        <div className="cr-text">
          <h2>{title}</h2>
          <p>{body}</p>
          <div className="cr-task">{task}</div>
        </div>
        <div className="cr-lab">
          <div className="cr-label">
            <FlaskConical /> {last ? "Данные задачи" : "Сетевая модель"}
            {!last && (
              <button
                aria-label="Сбросить эксперимент"
                onClick={() => setAttempt(attempt + 1)}
              >
                <RotateCcw />
              </button>
            )}
          </div>
          {last ? (
            <div className="cr-records">
              {question.records.map((line) => (
                <p key={line}>{line}</p>
              ))}
              {unit.id === "http" && passed && (
                <span
                  className="cr-photo"
                  role="img"
                  aria-label="Обложка с закатом"
                />
              )}
            </div>
          ) : (
            <Experiment step={step} pass={pass} key={attempt} />
          )}
        </div>
        <div className="cr-bottom">
          {last && (
            <>
              {!passed && (
                <p>
                  Осталось попыток · {limit - run.misses} из {limit}
                </p>
              )}
              {question.choices.length ? (
                <div className="cr-options">
                  {question.choices.map((text) => (
                    <button
                      key={text}
                      disabled={passed || run.waiting}
                      aria-pressed={text === input}
                      onClick={() => answer(text)}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              ) : (
                <form
                  className="cr-fix"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void answer(input);
                  }}
                >
                  <label>
                    Путь к обложке
                    <input
                      value={input}
                      disabled={passed || run.waiting}
                      spellCheck={false}
                      autoCapitalize="none"
                      maxLength={70}
                      onChange={(e) => setInput(e.target.value)}
                    />
                  </label>
                  <button disabled={passed || run.waiting || !input.trim()}>
                    Загрузить
                  </button>
                </form>
              )}
              <div role="status">
                {run.waiting && (
                  <>
                    <p className="cr-retry">Подсказка · {question.hint}</p>
                    {locked ? (
                      <p>
                        Попытки закончились. Повтори эксперимент, чтобы открыть
                        новую задачу.
                      </p>
                    ) : (
                      <div className="cr-tools">
                        <button
                          onClick={async () => {
                            if (await submit()) setInput("");
                          }}
                        >
                          Новая попытка
                        </button>
                      </div>
                    )}
                  </>
                )}
                {passed && (
                  <>
                    <p className="cr-good">Верно. {question.reason}</p>
                    <p>{unit.bridge}</p>
                  </>
                )}
              </div>
            </>
          )}
          <div className="cr-foot">
            <a href={step ? link(index, step - 1) : "#studio"}>
              <ArrowLeft /> Назад
            </a>
            {passed && unlocked > step ? (
              <a className="cr-action" href={next}>
                {last
                  ? index === units.length - 1
                    ? "К программе"
                    : "Следующий урок"
                  : step
                    ? "К задаче"
                    : "К эксперименту"}
                <ArrowRight />
              </a>
            ) : last && locked ? (
              <a className="cr-action" href={link(index, 1)}>
                Повторить эксперимент <ArrowRight />
              </a>
            ) : (
              !last && <span>Выполни действие в модели</span>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
