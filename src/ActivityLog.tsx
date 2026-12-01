import { useState } from "react";
import { categories } from "./activity";
import type { Profile } from "./model";
export function ActivityLog({ p }: { p: Profile }) {
  const [kind, setKind] = useState(""),
    events = (p.activity || [])
      .filter((a) => !kind || a.kind === kind)
      .slice()
      .reverse();
  return (
    <section className="activity">
      <h2>Журнал попыток</h2>
      <label className="case-field">
        Вид проверки
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Все проверки</option>
          {Object.entries(categories).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {events.length ? (
        <ol>
          {events.map((a, i) => (
            <li key={i}>
              <small>
                {new Date(a.at).toLocaleString("ru-RU")} · {categories[a.kind]}
              </small>
              <b>{a.subject}</b>
              <span>
                {a.passed ? "Зачтено" : "Требует повторения"} · ошибок{" "}
                {a.errors}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p>
          Для этого вида проверок пока нет записей. Журнал хранит последние 200
          попыток.
        </p>
      )}
    </section>
  );
}
