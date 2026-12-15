import { useState } from "react";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";
import { type Lesson, tracks } from "../course";
import { available, type Profile } from "../model";
import { courseRooms } from "../courseRooms";
import { findLessonStudy } from "../lessonStudy";
import { readableChoices } from "../distractors";
import { GlossaryText } from "../Glossary";
import { challenges } from "./challenges";
import { trials, dials } from "./models";

function InputTask({ id, pass }: { id: string; pass: () => void }) {
  const [, data, answer, hint, why] = challenges[id];
  const [value, setValue] = useState(""),
    [message, setMessage] = useState("");
  const done = message === why;
  return (
    <form
      className="experiment"
      onSubmit={(e) => {
        e.preventDefault();
        const correct =
          value.trim() === answer ||
          (["routes", "net-dns-logs", "events"].includes(id) &&
            value.trim().toUpperCase() === answer);
        setMessage(correct ? why : hint);
        if (correct) pass();
      }}
    >
      <pre>{data}</pre>
      <label>
        Твой ответ
        <input
          autoCapitalize="none"
          spellCheck={false}
          required
          disabled={done}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button disabled={done}>Проверить</button>
      {message && (
        <p aria-live="polite" className={done ? "cr-good" : "cr-retry"}>
          {done ? "Верно. " : "Попробуй ещё раз. "}
          {message}
        </p>
      )}
    </form>
  );
}
function Experiment({ id, pass }: { id: string; pass: () => void }) {
  const dial = dials[id];
  const [n, setN] = useState(dial?.start ?? 0);
  const [first, setFirst] = useState(id.length % 2 === 0);
  const [second, setSecond] = useState(!first);
  const [guess, setGuess] = useState(-1);
  const [order] = useState(() => (Math.random() < 0.5 ? [0, 1] : [1, 0]));
  if (dial) {
    const [result, ok] = dial.run(n);
    function update(v: number) {
      setN(v);
      if (dial.run(v)[1]) pass();
    }
    return (
      <div className="experiment">
        <b>{dial.prompt}</b>
        <pre>{result}</pre>
        <label>
          {dial.label}
          {n}
          <input
            aria-label={dial.label}
            type="range"
            min={0}
            max={dial.max}
            value={n}
            onChange={(e) => update(+e.target.value)}
          />
        </label>
        <div className="dial">
          <button disabled={n === 0} onClick={() => update(n - 1)}>
            −1
          </button>
          <button disabled={n === dial.max} onClick={() => update(n + 1)}>
            +1
          </button>
        </div>
        <p aria-live="polite">
          {ok
            ? "Цель достигнута. Можно продолжить эксперимент."
            : "Измени значение и проверь результат."}
        </p>
      </div>
    );
  }
  const [goal, a, b, x, y, result] = trials[id];
  const missing = id.length % 2 === 0 ? 1 : 0;
  const unlocked = guess === missing;
  return (
    <div className="experiment">
      <h2>{goal}</h2>
      {[a, b].map((label, i) => (
        <button
          key={i}
          role="switch"
          aria-checked={i ? second : first}
          disabled={!unlocked}
          onClick={() => {
            if (i) {
              setSecond(!second);
              if (first && !second) pass();
            } else {
              setFirst(!first);
              if (second && !first) pass();
            }
          }}
        >
          <span />
          {label}
        </button>
      ))}
      {unlocked ? (
        <p className="cr-log" key={String(first) + second}>
          {first && second
            ? result
            : [!first && x, !second && y].filter(Boolean).join(" ")}
        </p>
      ) : (
        <>
          <p>Один пункт пока выключен. Что из этого следует?</p>
          {order.map((i) => (
            <button key={i} onClick={() => setGuess(i)}>
              {[x, y][i]}
            </button>
          ))}
          {guess >= 0 && (
            <p className="cr-retry">
              Проверь, какое условие уже выполнено. Оно отмечено цветом.
            </p>
          )}
        </>
      )}
      {unlocked && (
        <small>
          Меняй условия и проследи, когда получится выполнить задачу.
        </small>
      )}
    </div>
  );
}
export function Topic({
  lesson,
  step,
  p,
  save,
}: {
  lesson: Lesson;
  step: number;
  p: Profile;
  save: () => void;
}) {
  const { id } = lesson;
  const room = courseRooms.find((r) => r.topics.includes(id))!;
  const [base, mechanics, diagram, example, walk, remember] =
    findLessonStudy(id)!;
  const [part, setPart] = useState(0),
    [choice, setChoice] = useState(-1),
    [passed, setPassed] = useState(false);
  const [order] = useState(() => {
    const ids = lesson.answers.map((_, i) => i);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  });
  const answers = readableChoices(lesson.answers, lesson.correct);
  const url = "#learn/" + id + "/";
  const back = "#studio/" + room.id;
  const unlocked = p.study?.[id] ?? 0;
  if (step > unlocked)
    return (
      <main className="cr-home">
        <a className="cr-action" href={url + (unlocked + 1)}>
          К текущему шагу <ArrowRight />
        </a>
      </main>
    );
  const nextId = room.topics[room.topics.indexOf(id) + 1];
  function pass() {
    if (!passed) {
      setPassed(true);
      save();
    }
  }
  return (
    <main className="cr-home cr-lesson">
      <div className="cr-kicker">
        {tracks[lesson.track]} · {room.title}
      </div>
      <h1>{lesson.title}</h1>
      <div className="cr-steps">
        {["Разбор", "Эксперимент", "Задача"].map((label, i) => (
          <div key={i} className={i <= step ? "active" : ""}>
            {i < step ? <Check /> : "0" + (i + 1)} {label}
          </div>
        ))}
      </div>
      <div className="cr-split">
        <div className="cr-text">
          <h2>
            {["Как это работает", "Проверь на примере", "Твой ход"][step]}
          </h2>
          <p>
            <GlossaryText
              text={
                step === 0
                  ? [base, mechanics, example][part]
                  : step === 1
                    ? walk
                    : (challenges[id]?.[0] ?? lesson.exercise)
              }
            />
          </p>
          {step === 0 ? (
            <div className="cr-task">
              {part === 2
                ? remember
                : "Открой следующий пункт схемы, чтобы увидеть объяснение."}
            </div>
          ) : (
            <details>
              <summary>Вспомнить правило</summary>
              <p>{remember}</p>
              <p>{lesson.example}</p>
            </details>
          )}
        </div>
        <div className="cr-lab">
          {step === 0 ? (
            <div className="experiment">
              <small>Схема · {part + 1} / 3</small>
              {diagram.map((entry, i) => {
                const [label, text] = entry.split("|");
                return (
                  <button
                    key={entry + i}
                    disabled={i > part + 1}
                    aria-pressed={i === part}
                    onClick={() => {
                      setPart(i);
                      if (i === 2) pass();
                    }}
                  >
                    <b>{label}</b>
                    {i <= part ? <span>{text}</span> : <ArrowRight />}
                  </button>
                );
              })}
            </div>
          ) : step === 1 ? (
            <Experiment id={id} pass={pass} />
          ) : challenges[id] ? (
            <InputTask id={id} pass={pass} />
          ) : (
            <div className="experiment">
              {order.map((i) => (
                <button
                  key={i}
                  aria-pressed={choice === i}
                  disabled={passed}
                  onClick={() => {
                    setChoice(i);
                    if (i === lesson.correct) pass();
                  }}
                >
                  {answers[i]}
                </button>
              ))}
              {choice >= 0 && (
                <p
                  aria-live="polite"
                  className={passed ? "cr-good" : "cr-retry"}
                >
                  {passed ? "Верно. " : "Попробуй ещё раз. "}
                  {lesson.feedback}
                </p>
              )}
            </div>
          )}
        </div>
        <div className="cr-bottom">
          {step === 2 && passed && (
            <>
              <p>{remember}</p>
              <a
                href={
                  "#academy/" +
                  room.id +
                  "/exam" +
                  (p.name &&
                  (available(lesson.requires, p) || p.completed.includes(id))
                    ? "/" + id
                    : "")
                }
              >
                К экзамену →
              </a>
            </>
          )}
          <div className="cr-foot">
            <a href={step ? url + step : back}>
              <ArrowLeft />
              Назад
            </a>
            {passed && unlocked > step && (
              <a
                className="cr-action"
                href={
                  step < 2
                    ? url + (step + 2)
                    : nextId
                      ? "#learn/" +
                        nextId +
                        "/" +
                        (((p.study?.[nextId] ?? 0) % 3) + 1)
                      : back
                }
              >
                {step === 0
                  ? "К эксперименту"
                  : step === 1
                    ? "К задаче"
                    : nextId
                      ? "Следующая тема"
                      : "К комнате"}
                <ArrowRight />
              </a>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
