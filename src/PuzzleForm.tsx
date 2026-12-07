import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { puzzleSolved, type LogPuzzle } from "./engagement";
import "./engagement.css";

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
    <h2 ref={heading} tabIndex={-1}>Ответ принят</h2>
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
