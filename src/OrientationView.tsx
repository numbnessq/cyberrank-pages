import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ORIENTATION_SIZE, orientationAccess, orientationOptions, orientationQuestion,
  orientationReport, type Orientation,
} from "./orientation";
import "./orientation.css";

type Props = {
  state?: Orientation;
  start: () => Promise<void>;
  skip: () => Promise<void>;
  answer: (id: string, index: number, response: string | null) => Promise<void>;
};

const labels = { confident: "Уверенно", review: "Нужно подтянуть", start: "Начать с нуля" };

export function OrientationInvitation({ state, skip }: Pick<Props, "state" | "skip">) {
  return <section className="orientation-invite" aria-labelledby="orientation-invitation">
    <div>
      <h2 id="orientation-invitation">Узнаем, с чего начать</h2>
      <p>40 мини-задач, около 15 минут. Получите рекомендацию по маршруту.</p>
    </div>
    <div className="orientation-actions">
      <a className="primary action-link" href="#orientation">{state?.run ? "Продолжить тест" : "Пройти тест"}</a>
      <button type="button" onClick={() => void skip()}>Начать с нуля</button>
    </div>
  </section>;
}

export function OrientationView({ state, start, skip, answer }: Props) {
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const heading = useRef<HTMLHeadingElement>(null);
  const run = state?.run;
  const question = orientationQuestion(run);
  const position = run?.answers.length ?? 0;
  const report = orientationReport(state);
  const access = orientationAccess(state, now);
  const recommended = [...report].sort((a, b) => a.correct - b.correct)[0];

  useEffect(() => {
    heading.current?.focus();
  }, [question?.id, run?.finishedAt]);

  useEffect(() => {
    if (access.state !== "wait") return;
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [access.state]);

  async function act(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try { await action(); }
    finally { setBusy(false); }
  }

  function commit(value: string | null) {
    if (run) void act(() => answer(run.id, position, value));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("answer");
    if (typeof value === "string" && value.trim()) commit(value);
  }

  return <article className="assessment entry-mission orientation">
    <a className="back" href="#home">← На главную</a>
    <h1>Входной тест</h1>
    {run && question ? <>
      <p aria-live="polite">Вопрос {position + 1} из {ORIENTATION_SIZE}</p>
      <progress aria-label="Ход входного теста" max={ORIENTATION_SIZE} value={position} />
      <h2 ref={heading} tabIndex={-1}>{question.prompt}</h2>
      <pre className="mission-log" aria-label="Данные задания">{question.evidence}</pre>
      {question.kind === "entry" ? <form key={question.id} className="mission-answer" onSubmit={submit}>
        <label>Ответ
          <input name="answer" required maxLength={100} spellCheck={false} autoComplete="off" disabled={busy} />
        </label>
        <button type="submit" className="primary" disabled={busy}>Сохранить ответ</button>
      </form> : <div className="options">
        {orientationOptions(run, question).map(({ id, text }) =>
          <button type="button" key={id} disabled={busy} onClick={() => commit(id)}>{text}</button>)}
      </div>}
      <div className="orientation-actions">
        <button type="button" disabled={busy} onClick={() => commit(null)}>Пока не знаю</button>
        <button type="button" disabled={busy} onClick={() => void act(skip)}>Пропустить тест</button>
      </div>
      <p className="study-context">Можно выйти и вернуться к этому вопросу. Сохранённый ответ изменить нельзя.</p>
    </> : recommended ? <>
      <h2 ref={heading} tabIndex={-1}>Ваш результат</h2>
      <p>Результат подсказывает, что изучать. Учебные зачёты и OVR сохраняют прежние значения.</p>
      <h3>Начните с блока «{recommended.label}»</h3>
      <div className="orientation-actions">
        <a className="action-link" href="#tree">Открыть карту навыков →</a>
        <a className="action-link" href={"#" + recommended.startAt}>Открыть рекомендуемую тему</a>
      </div>
      <ul className="orientation-report">
        {report.map((block) => <li key={block.id}>
          <strong>{block.label}</strong><span>{labels[block.level]} · {block.correct}/5</span>
          {block.level === "confident" && <small>Пропущено по тесту · материал доступен на карте</small>}
          <p>{block.focus}</p>
        </li>)}
      </ul>
      {access.state === "wait" && <p>Следующая попытка откроется {new Date(access.until).toLocaleString("ru-RU")}.</p>}
      {access.state === "exhausted" && <p>Все доступные наборы использованы. Можно вернуться к маршруту.</p>}
      {access.state === "ready" && <button type="button" disabled={busy} onClick={() => void act(start)}>Пройти ещё раз</button>}
    </> : <>
      <h2 ref={heading} tabIndex={-1}>Узнаем, с чего начать</h2>
      <p>Восемь блоков по пять задач. После пробных вопросов сложность меняется по вашим ответам. При неуверенности выбирайте «Пока не знаю».</p>
      <div className="orientation-actions">
        <button className="primary" type="button" disabled={busy} onClick={() => void act(start)}>Пройти тест</button>
        <button type="button" disabled={busy} onClick={() => void act(skip)}>Начать с нуля</button>
      </div>
    </>}
  </article>;
}
