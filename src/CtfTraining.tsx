import { useEffect, useRef, useState, type FormEvent } from "react";
import { ctfDigest, ctfElapsed, ctfFinished, ctfPoints, ctfSets, contestMs, writeupFields,
  type CtfAction, type CtfMode, type CtfRuns, type CtfSet, type Writeup } from "./ctf";
import { localPractice } from "./localPracticeData";
import { PracticeFiles, practiceFolder } from "./LocalPractice";
import "./ctfTraining.css";

const catalog = new Map(localPractice.map((exercise) => [exercise.id, exercise]));
const setIds = Object.keys(ctfSets) as CtfSet[];
const clock = (milliseconds: number) => {
  const seconds = Math.ceil(Math.max(0, milliseconds) / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, "0")).join(":");
};

export function CtfTraining({ runs, named, enrol, act }: {
  runs: CtfRuns;
  named: boolean;
  enrol: () => void;
  act: (set: CtfSet, mode: CtfMode, action: CtfAction) => Promise<CtfRuns | undefined>;
}) {
  const [set, setSet] = useState<CtfSet>("evidence");
  const [mode, setMode] = useState<CtfMode>("contest");
  const [selected, setSelected] = useState<string>(ctfSets.evidence.tasks[0]);
  const [now, setNow] = useState(Date.now);
  const [message, setMessage] = useState("");
  const [writeupMessage, setWriteupMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const key = `${set}:${mode}` as const;
  const run = runs[key];
  const activeClock = !!run && run.pausedAt === undefined && !ctfFinished(run, mode, now);
  useEffect(() => {
    if (!activeClock) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [activeClock]);

  const exercise = catalog.get(selected)!;
  const ids = ctfSets[set].tasks;
  const task = run?.tasks[selected];
  const finished = !!run && ctfFinished(run, mode, now);
  const status = !run ? "Готов к старту" : finished ? "Завершён" :
    run.pausedAt !== undefined ? "На паузе" : "Идёт попытка";
  const locked = !run || finished || run.pausedAt !== undefined || task?.solvedAt !== undefined;
  const delay = Math.max(0, (task?.retryAt ?? 0) - now);
  const canStart = mode === "practice" || !runs[`${set}:practice`]?.revealed;
  const runningContest = runs[`${set}:contest`];
  const revealDisabled = !!runningContest && !ctfFinished(runningContest, "contest", now);

  async function perform(action: () => CtfAction | Promise<CtfAction>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setMessage("");
    try {
      const request = await action();
      const updated = await act(set, mode, request);
      setNow(Date.now());
      if (request.kind === "answer" && updated) {
        const progress = updated[key]?.tasks[request.task];
        setMessage(progress?.solvedAt !== undefined ? "Флаг принят." :
          (progress?.wrong ?? 0) > (task?.wrong ?? 0) ? "Флаг не подошёл." : "Ответ не записан. Проверьте состояние попытки.");
      }
      if (request.kind === "writeup" && updated?.[key]?.tasks[request.task]?.writeup)
        setWriteupMessage("Разбор сохранён.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  function answer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("flag");
    const flag = typeof value === "string" ? value.trim() : "";
    if (!/^CR\{[a-f0-9]{20}\}$/.test(flag)) {
      setMessage("Вставьте флаг CR{…} из результата локальной проверки.");
      return;
    }
    void perform(async () => ({ kind: "answer", task: selected, digest: await ctfDigest(flag), now: Date.now() }));
  }
  function writeup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const notes = Object.fromEntries(writeupFields.map(([id]) => [id, String(data.get(id) ?? "").trim()])) as Writeup;
    setWriteupMessage("");
    void perform(() => ({ kind: "writeup", task: selected, notes, now: Date.now() }));
  }
  const command = "py check.py " + exercise.id + " --flag";

  return <section className="ctf-page">
    <h1>Личный CTF</h1>
    <p>Решайте задачи в Python и переносите флаги из локальной проверки. В соревновании 45 минут на набор. Тренировку можно поставить на паузу.</p>
    <div className="ctf-selectors">
      <label className="case-field">Набор
        <select value={set} disabled={busy} onChange={(event) => {
          const next = event.target.value as CtfSet;
          setSet(next);
          setSelected(ctfSets[next].tasks[0]);
          setMessage("");
          setWriteupMessage("");
          setNow(Date.now());
        }}>
          {setIds.map((id) => <option key={id} value={id}>{ctfSets[id].title}</option>)}
        </select>
      </label>
      <label className="case-field">Режим
        <select value={mode} disabled={busy} onChange={(event) => {
          setMode(event.target.value as CtfMode);
          setMessage("");
          setWriteupMessage("");
          setNow(Date.now());
        }}>
          <option value="contest">Соревнование</option>
          <option value="practice">Тренировка</option>
        </select>
      </label>
    </div>
    <div className="ctf-status">
      <div><small>{mode === "contest" ? "Осталось" : "Прошло"}</small>
        <strong role="timer">{clock(mode === "contest" ? contestMs - (run ? ctfElapsed(run, now) : 0) : run ? ctfElapsed(run, now) : 0)}</strong></div>
      <div aria-live="polite"><small>{status}</small>
        <strong>{Object.values(run?.tasks ?? {}).filter((item) => item.solvedAt !== undefined).length} / {ids.length} · {run ? ctfPoints(run) : 0} баллов</strong></div>
      <div className="ctf-controls">
        {!run && named && canStart && <button className="primary" disabled={busy} onClick={() => void perform(() => ({ kind: "start", now: Date.now() }))}>Начать набор</button>}
        {!run && named && !canStart && <span>Разбор уже открыт в тренировке.</span>}
        {!named && <button className="primary" onClick={enrol}>Создать профиль</button>}
        {run && !finished && <>
          {mode === "practice" && <button className="secondary" disabled={busy} onClick={() => void perform(() => ({ kind: run.pausedAt === undefined ? "pause" : "resume", now: Date.now() }))}>
            {run.pausedAt === undefined ? "Пауза" : "Продолжить"}
          </button>}
          <button className="secondary" disabled={busy} onClick={() => void perform(() => ({ kind: "finish", now: Date.now() }))}>Завершить набор</button>
        </>}
        {finished && !run?.revealed && <button className="secondary" disabled={busy || revealDisabled} onClick={() => void perform(() => ({ kind: "reveal", now: Date.now() }))}>Открыть разборы</button>}
      </div>
    </div>
    {run ? <>
      <PracticeFiles />
      <div className="ctf-workbench">
        <nav aria-label="Задачи набора" className="ctf-task-list">
          {ids.map((id) => <button key={id} aria-pressed={selected === id} disabled={busy} onClick={() => { setSelected(id); setMessage(""); setWriteupMessage(""); }}>
            {catalog.get(id)!.title}{run.tasks[id]?.solvedAt !== undefined ? " ✓" : ""}
          </button>)}
        </nav>
        <article className="ctf-task">
          <h2>{exercise.title}</h2>
          <p>{exercise.task}</p>
          <p>Функция <code>{exercise.fn}</code> в <code>student.py</code>.</p>
          <pre className="lab-evidence"><code>{command}</code></pre>
          {!finished && task?.solvedAt === undefined && <form onSubmit={answer} key={selected} className="ctf-submit">
            <label className="case-field">Флаг
              <input name="flag" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={24} disabled={locked || busy} required placeholder="CR{…}" />
            </label>
            <button type="submit" className="primary" disabled={locked || busy || delay > 0}>Проверить флаг</button>
          </form>}
          <p className="ctf-feedback" aria-live="polite">{message || (task?.solvedAt !== undefined ? "Зачтено" : "")}</p>
          {delay > 0 && !locked && <p>Следующая попытка через {Math.ceil(delay / 1000)} с.</p>}
          <p>Открыто подсказок {task?.hints ?? 0} из 3. Ошибок {task?.wrong ?? 0}.</p>
          <ol>{exercise.hints.slice(0, task?.hints ?? 0).map((hint) => <li key={hint}>{hint}</li>)}</ol>
          {!locked && (task?.hints ?? 0) < 3 && <button className="secondary" disabled={busy} onClick={() => void perform(() => ({ kind: "hint", task: selected, now: Date.now() }))}>Открыть подсказку</button>}
          {task?.solvedAt !== undefined && <details className="ctf-writeup" key={key + selected}>
            <summary>Мой разбор задачи</summary>
            <p>Проверьте, сможет ли коллега повторить шаги и найти то же свидетельство. Текст сохраняется в профиле. Баллы за него не начисляются.</p>
            <form onSubmit={writeup}>
              {writeupFields.map(([id, label]) => <label key={id} className="case-field">{label}
                <textarea name={id} rows={2} maxLength={1200} defaultValue={task.writeup?.[id]} />
              </label>)}
              <button type="submit" className="secondary" disabled={busy}>Сохранить разбор</button>
              <p aria-live="polite">{writeupMessage}</p>
            </form>
          </details>}
          {run.revealed && <section>
            <h3>Разбор</h3>
            <p>{exercise.reasoning}</p>
            <a className="action-link" href={practiceFolder + "reference.py"} download>Скачать эталоны</a>{" "}
            <a className="action-link" href={practiceFolder + "README.md"} download>Шаблон отчёта</a>
          </section>}
        </article>
      </div>
    </> : <p>{ids.length} задач в наборе. Задачи открываются после старта. <a className="action-link" href="#local-practice">Посмотреть каталог</a></p>}
    <p className="study-context">За задачу начисляется до 100 баллов. Подсказка стоит 15 баллов, неверный флаг — 10. Флаги и проверки можно восстановить по исходникам статического сайта. Баллы предназначены для личной практики.</p>
    <details className="ctf-next">
      <summary>Где продолжить практику</summary>
      <ul>
        <li>Веб-безопасность и HTTP. Академия бесплатна, аккаунт сохраняет прогресс. <a className="action-link" href="https://portswigger.net/web-security">PortSwigger Web Security Academy</a></li>
        <li>Основы Linux, сети и SOC. Часть комнат бесплатна, доступ к маршрутам зависит от плана. <a className="action-link" href="https://tryhackme.com/pricing">TryHackMe</a></li>
        <li>Системные основы и технические модули. Tier 0 бесплатен, остальные модули открываются за кредиты или по плану. <a className="action-link" href="https://help.hackthebox.com/en/articles/12741910-academy-modules-paths">HTB Academy</a></li>
      </ul>
    </details>
  </section>;
}
