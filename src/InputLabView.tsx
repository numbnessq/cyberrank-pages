import { useState, type FormEvent } from "react";
import { checkInputLab, type InputLab } from "./inputLabs";

export function InputLabView({ lab, credited, record }: {
  lab: InputLab;
  credited: boolean;
  record: () => Promise<boolean>;
}) {
  const [values, setValues] = useState(() => lab.fields.map(() => ""));
  const [feedback, setFeedback] = useState<boolean[]>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const result = checkInputLab(lab, values);
    setFeedback(result);
    if (!result.every(Boolean)) {
      setStatus("Сверьте поля с подсказками и попробуйте ещё раз.");
      return;
    }
    setBusy(true);
    try {
      setStatus(await record() ? lab.explanation : "Ответы верны. Для зачёта нужен профиль.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="assessment input-lab">
      <small>{lab.track} · Самостоятельный ввод</small>
      <h2>{lab.title}</h2>
      <p>{lab.scenario}</p>
      <pre className="lab-evidence"><code>{lab.evidence}</code></pre>
      {lab.resources && (
        <ul className="lab-resources" aria-label="Файлы для практикума">
          {lab.resources.map((resource) => (
            <li key={resource.file}>
              <a className="action-link" download href={import.meta.env.BASE_URL + "python-practice/" + resource.file}>
                {resource.label}
              </a>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit}>
        {lab.fields.map((field, index) => {
          const hintId = lab.id + "-hint-" + index;
          const fieldId = lab.id + "-answer-" + index;
          return (
            <div key={field.label} className="case-field">
              <label htmlFor={fieldId}>{field.label}</label>
              <input
                id={fieldId}
                autoComplete="off"
                spellCheck={false}
                maxLength={field.format === "json" ? 600 : 70}
                value={values[index]}
                aria-invalid={feedback?.[index] === false}
                aria-describedby={feedback?.[index] === false ? hintId : undefined}
                onChange={(event) => {
                  setValues(values.map((value, i) => i === index ? event.target.value : value));
                  setFeedback(undefined);
                  setStatus("");
                }}
              />
              {feedback?.[index] === false && <small id={hintId}>{field.hint}</small>}
            </div>
          );
        })}
        <button className="primary" disabled={busy || values.some((value) => !value.trim())}>
          Проверить ответы
        </button>
      </form>
      <p role="status">{status}</p>
      {credited && <b>{lab.creditLabel ?? "Практикум зачтён"}</b>}
    </article>
  );
}
