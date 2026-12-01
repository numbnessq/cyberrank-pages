import { useState, type FormEvent } from "react";
import { runReviewChecks, type ReviewLab } from "./reviewLabs";

export function ReviewLabView({ lab, record, credited }: {
  lab: ReviewLab;
  record: () => Promise<boolean>;
  credited: boolean;
}) {
  const [stage, setStage] = useState<"inspect" | "confirm" | "fix">("inspect");
  const [evidence, setEvidence] = useState("");
  const [choice, setChoice] = useState<0 | 1 | 2>(0);
  const [result, setResult] = useState<ReturnType<typeof runReviewChecks>>();
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  function confirm(event: FormEvent) {
    event.preventDefault();
    const ids = new Set(evidence.toUpperCase().split(/[\s,;]+/).filter(Boolean));
    const failed = runReviewChecks(lab, 0).filter((check) => !check.passed);
    if (ids.size !== failed.length || failed.some((check) => !ids.has(check.id))) {
      setFeedback("Сопоставьте исходное правило с требованием и укажите все несовпадения.");
      return;
    }
    setFeedback("Свидетельства подтверждены. Выберите изменение правил.");
    setResult(undefined);
    setStage("fix");
  }

  async function retest() {
    if (busy) return;
    const checks = runReviewChecks(lab, choice, true);
    setResult(checks);
    if (!checks.every((check) => check.passed)) {
      setFeedback("Часть проверок не прошла. Сравните ожидаемый и наблюдаемый результаты.");
      return;
    }
    setBusy(true);
    try {
      setFeedback(await record() ? lab.explanation : "Все проверки прошли. Для зачёта нужен профиль.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="assessment input-lab">
      <small>Пентест · Ревью и регрессия</small>
      <h2>{lab.title}</h2>
      <p>{lab.requirement}</p>
      <pre className="lab-evidence"><code>{lab.code}</code></pre>
      {stage === "inspect" && (
        <button className="primary" onClick={() => {
          setStage("confirm");
        }}>Запустить исходные проверки</button>
      )}
      {stage === "fix" && (
        <fieldset className="case-events review-lab-options">
          <legend>Выберите изменение</legend>
          {lab.changes.map((change, index) => (
            <label key={change.name}>
              <input type="radio" name="review-change" checked={choice === index} onChange={() => {
                setChoice(index as 0 | 1 | 2);
                setResult(undefined);
                setFeedback("");
              }} />
              <span>{change.name}</span>
            </label>
          ))}
        </fieldset>
      )}
      {stage === "fix" && (
        <>
          <p>{lab.changes[choice].decision}</p>
          <button className="primary" onClick={retest} disabled={busy}>Прогнать регрессию</button>
        </>
      )}
      {result && (
        <ul className="review-lab-results" aria-label="Результаты проверок">
          {result.map((check) => (
            <li key={check.id}>
              <b>{check.id} · {check.fixture}</b>
              <span>Ожидалось: {check.expected}. Получено: {check.actual}.</span>
              {stage === "fix" && <span>{check.passed ? "Совпадает" : "Расхождение"}</span>}
            </li>
          ))}
        </ul>
      )}
      {stage === "confirm" && (
        <form onSubmit={confirm}>
          <p>Прочитайте правило и предскажите, в каких случаях оно нарушит требование.</p>
          <ul className="review-lab-results" aria-label="Исходные сценарии">
            {lab.checks.map((check) => <li key={check.id}><b>{check.id} · {check.fixture}</b></li>)}
          </ul>
          <label className="case-field">
            Идентификаторы всех нарушенных проверок
            <input value={evidence} maxLength={70} onChange={(event) => setEvidence(event.target.value)} />
          </label>
          <button className="primary" disabled={!evidence.trim()}>Подтвердить по журналу</button>
        </form>
      )}
      <p role="status">{feedback}</p>
      {credited && <b>Практикум зачтён</b>}
    </article>
  );
}
