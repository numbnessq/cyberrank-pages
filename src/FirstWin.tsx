import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { firstPuzzle, puzzleSolved, type LogPuzzle } from "./engagement";
import { PracticeDebrief } from "./PracticeDebrief";
import type { PracticeEntry } from "./practiceJournal";
import "./engagement.css";

export function FirstWinBanner() {
  return <section className="first-mission" aria-labelledby="first-mission-title">
    <div>
      <h2 id="first-mission-title">Первый взлом за минуту</h2>
      <p>Откройте учебный журнал, найдите флаг и получите доступ.</p>
    </div>
    <a className="primary action-link first-mission-button" href="#first-win">
      <KeyRound size={20} aria-hidden="true" /> Взломать за 60 секунд
    </a>
  </section>;
}

export function PuzzleForm({ puzzle, solved, onSolved, showExplanation = true }: {
  puzzle: LogPuzzle; solved: boolean; onSolved: () => void; showExplanation?: boolean;
}) {
  const [delayed, setDelayed] = useState(false);
  const [mistake, setMistake] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (solved) {
      heading.current?.focus();
      return;
    }
    const timer = setTimeout(() => setDelayed(true), 30000);
    return () => clearTimeout(timer);
  }, [solved]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("answer");
    if (typeof value === "string" && puzzleSolved(puzzle, value)) onSolved();
    else setMistake(true);
  }
  if (solved) return <div className="mission-success">
    <ShieldCheck size={32} aria-hidden="true" />
    <h2 ref={heading} tabIndex={-1}>{puzzle === firstPuzzle ? "Доступ получен" : "Ответ принят"}</h2>
    {showExplanation && <p>{puzzle.explanation}</p>}
  </div>;
  return <>
    <p>{puzzle.task}</p>
    <pre className="mission-log" aria-label="Учебный журнал">{puzzle.log.join("\n")}</pre>
    <p id="mission-hint">{puzzle.hint}</p>
    <p role="status">{delayed ? puzzle.followup : ""}</p>
    <form className="mission-answer" onSubmit={submit}>
      <label>Ответ
        <input required name="answer" maxLength={70} aria-describedby="mission-hint" autoComplete="off" spellCheck={false} />
      </label>
      <button className="primary" type="submit">Проверить ответ <ArrowRight size={16} aria-hidden="true" /></button>
    </form>
    {mistake && <p role="status">Ответ не совпал. Сверьте значение с нужной строкой журнала.</p>}
  </>;
}

export function FirstWin({ saved, save, offerQuick, entry, saveNote }: {
  saved: boolean; save: () => Promise<void>; offerQuick: boolean;
  entry?: PracticeEntry; saveNote: (value: string) => Promise<boolean>;
}) {
  const [solved, setSolved] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!saved) title.current?.focus();
  }, [saved]);
  return <article className="assessment entry-mission">
    <a className="back" href="#home">← На главную</a>
    <h1 ref={title} tabIndex={-1}>Первый взлом за 60 секунд</h1>
    <PuzzleForm puzzle={firstPuzzle} solved={solved || saved} onSolved={() => setSolved(true)} />
    {saved ? <p role="status">Первая победа сохранена в профиле.</p> : solved && (
      <button className="primary" onClick={() => void save()}>Сохранить первую победу</button>
    )}
    {(solved || saved) && offerQuick && <p><a className="action-link" href="#quick-level">Подобрать уровень за 2–3 минуты</a></p>}
    {(solved || saved) && <PracticeDebrief entry={entry} save={saveNote}
      trail="Вы нашли запрос к архиву и сверили код ответа перед тем, как взять значение из строки."
      event={firstPuzzle.log.join("\n")}
      control="Проверьте, почему запрос получал разные статусы. Исключите запись чувствительных данных из журналов и тестируйте доступ с каждой ролью." />}
  </article>;
}
