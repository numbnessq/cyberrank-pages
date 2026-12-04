import { useState } from "react";
import { arrangeCaseAnswers, caseSolved, type CaseFile } from "./casework";
export function CaseView({
  c,
  credited,
  record,
}: {
  c: CaseFile;
  credited: boolean;
  record: () => Promise<boolean>;
}) {
  const [evidence, setEvidence] = useState<number[]>([]),
    [conclusion, setConclusion] = useState(-1),
    [follow, setFollow] = useState(""),
    [status, setStatus] = useState("");
  const [{ conclusions, followOptions }] = useState(() => arrangeCaseAnswers(c));
  return (
    <article className="assessment">
      <small>{c.track} · Анализ свидетельств</small>
      <h2>{c.title}</h2>
      <p>{c.intro}</p>
      {c.guide && <details>
        <summary>Теория и локальное задание</summary>
        <ol>{c.guide.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <p>Скачайте файлы в одну папку. Решите сводку отказов, затем попробуйте задачи по grep/awk, правам и процессам. Проверка печатает разбор после попытки.</p>
        <ul>{c.guide.files.map(({ name, label }) => <li key={name}>
          <a href={import.meta.env.BASE_URL + "bash-practice/" + name} download>{label}</a>
        </li>)}</ul>
        <pre><code>{c.guide.command}</code></pre>
      </details>}
      <fieldset className="case-events">
        <legend>Журнал наблюдений</legend>
        {c.events.map((event, i) => (
          <label key={event}>
            <input
              type="checkbox"
              checked={evidence.includes(i)}
              onChange={(e) =>
                setEvidence(
                  e.target.checked
                    ? [...evidence, i]
                    : evidence.filter((n) => n !== i),
                )
              }
            />
            <code>{event}</code>
          </label>
        ))}
      </fieldset>
      <label className="case-field">
        Какой вывод подтверждён?
        <select
          value={conclusion}
          onChange={(e) => setConclusion(+e.target.value)}
        >
          <option value={-1}>Выберите вывод</option>
          {conclusions.map(({ id, text }) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
      </label>
      <label className="case-field">
        Что проверить дальше?
        <select value={follow} onChange={(e) => setFollow(e.target.value)}>
          <option value="">Выберите проверку</option>
          {followOptions.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button
        className="primary"
        disabled={evidence.length === 0 || conclusion < 0 || !follow}
        onClick={async () => {
          if (!caseSolved(c, evidence, conclusion, follow))
            setStatus(
              "Проверьте выбранные записи, пределы наблюдения и следующий шаг.",
            );
          else if (await record()) setStatus(c.explain);
        }}
      >
        Сдать разбор
      </button>
      <p role="status">{status}</p>
      {credited && <b>Практикум зачтён</b>}
      {c.reading && <p><a href={c.reading.url} target="_blank" rel="noopener noreferrer">{c.reading.label}</a></p>}
    </article>
  );
}
