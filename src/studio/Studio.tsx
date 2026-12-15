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
} from "lucide-react";
import { units } from "./content";
import { experiments } from "./Experiments";
import { advance } from "./progress";
import { ratings, type Profile } from "../model";
import { courseRooms } from "../courseRooms";
import { appLessons, tracks } from "../course";
import { directions } from "../directions";
import { frames, frameFor } from "../collection";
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
            {r.xp} XP · Уровень {r.level} · {r.ovr} OVR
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
        Уроки дают до 40% оставшегося пути от базового рейтинга к 99. Для роста
        базового рейтинга сдавай экзамены, проходи практикумы и возвращайся к
        повторениям.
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
export function Studio({ route, p, commit }: Props) {
  const [prefix, id, s] = route.split("/");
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
  async function save() {
    if (lock.current || (scores[key] ?? 0) > step) return;
    lock.current = true;
    const after = ratings(advance(p, key, step + 1));
    const ok = await commit((latest) => advance(latest, key, step + 1));
    lock.current = false;
    if (ok)
      setReward(
        "+" +
          (after.xp - r.xp) +
          " XP" +
          (after.ovr > r.ovr ? "  ·  +" + (after.ovr - r.ovr) + " OVR" : "") +
          (after.level > r.level ? "  ·  Уровень " + after.level : ""),
      );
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
          {active || id === "player" ? (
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
          <a className="game-link" href="#game">Игра · Второй я</a>
          <a className="cr-level" href="#studio/player">
            <UserRound />
            Уровень {r.level}
            <i>
              <span style={{ width: (r.xp % 100) + "%" }} />
            </i>
            <small>{r.xp % 100} / 100 XP</small>
          </a>
        </div>
      </div>
      {reward && (
        <div aria-live="polite" className="reward" key={reward}>
          {reward}
        </div>
      )}
      {id === "player" ? (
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
                          "35 XP"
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
                  <summary>Как растёт рейтинг</summary>
                  <p>
                    Разбор даёт 5 XP, эксперимент ещё 10, задача ещё 20. За
                    каждые 100 XP ты получаешь уровень. Повторять можно без
                    ограничений, очки за шаг начисляются один раз.
                  </p>
                  <p>
                    Уроки повышают характеристику направления и общий рейтинг
                    OVR. За экзамены, лаборатории и повторения рейтинг растёт
                    дальше. Рамки открываются при 20, 40, 55, 75 и 90 OVR.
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
}: {
  index: number;
  step: number;
  save: () => void;
  unlocked: number;
}) {
  const [passed, setPassed] = useState(false),
    [choice, setChoice] = useState(-1),
    [attempt, setAttempt] = useState(0);
  const unit = units[index],
    Experiment = experiments[index];
  const [title, body, task] = unit.steps[step];
  const last = step === 2;
  const next = last
    ? index === units.length - 1
      ? "#studio"
      : link(index + 1, 0)
    : link(index, step + 1);
  function pass() {
    if (!passed) {
      setPassed(true);
      save();
    }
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
          <Experiment step={step} pass={pass} key={attempt} />
        </div>
        <div className="cr-bottom">
          {last && unit.choices.length > 0 && (
            <div className="cr-options">
              {unit.choices.map(([text], i) => (
                <button
                  key={i}
                  disabled={passed}
                  aria-pressed={i === choice}
                  onClick={() => {
                    setChoice(i);
                    if (i === unit.answer) pass();
                  }}
                >
                  {text}
                </button>
              ))}
            </div>
          )}
          <div aria-live="polite">
            {choice >= 0 && (
              <p className={passed ? "cr-good" : "cr-retry"}>
                {passed ? "Верно. " : "Попробуй ещё раз. "}
                {unit.choices[choice][1]}
              </p>
            )}
            {passed && last && <p>{unit.bridge}</p>}
          </div>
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
            ) : (
              <span>
                {last && unit.choices.length
                  ? "Выбери ответ"
                  : "Выполни действие в модели"}
              </span>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
