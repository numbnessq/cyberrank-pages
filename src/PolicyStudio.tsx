import { useState } from "react";
import { archiveHints, archiveScenarios, checkArchivePolicy } from "./archivePolicy";
import { PracticeDebrief } from "./PracticeDebrief";
import type { PracticeEntry } from "./practiceJournal";

export function PolicyStudio({ saved, record, entry, saveNote }: {
  saved: boolean; record: () => Promise<void>; entry?: PracticeEntry; saveNote: (value: string) => Promise<boolean>;
}) {
  const [allowed, setAllowed] = useState<string[]>([]);
  const [result, setResult] = useState<ReturnType<typeof checkArchivePolicy>>();
  const [hint, setHint] = useState(-1);
  const [busy, setBusy] = useState(false);
  const solved = !!result?.every(({ passed }) => passed);
  return <article className="assessment entry-mission">
    <a className="back" href="#home">← На главную</a>
    <h1>Пульт доступа к архиву</h1>
    <p>Настройте права по правилам архива. Затем проверьте, смогут ли читатель, редактор, владелец и гость выполнить свои операции.</p>
    <p>Читатель видит опубликованные отчёты. Редактор меняет свой черновик. Владелец публикует согласованный отчёт. Гостю архив закрыт.</p>
    <form onSubmit={async (event) => {
      event.preventDefault();
      const report = checkArchivePolicy(allowed);
      setResult(report);
      if (report.every(({ passed }) => passed) && !saved) {
        setBusy(true);
        try { await record(); }
        finally { setBusy(false); }
      }
    }}>
      <fieldset className="archive-policy">
        <legend>Разрешённые действия</legend>
        {archiveScenarios.map((item) => <label key={item.id}>
          <input type="checkbox" checked={allowed.includes(item.id)} disabled={busy} onChange={(event) => {
            setAllowed(event.target.checked ? [...allowed, item.id] : allowed.filter((id) => id !== item.id));
            setResult(undefined);
          }} />
          <span><b>{item.actor}</b> {item.operation}</span>
        </label>)}
      </fieldset>
      <div className="archive-actions">
        <button className="primary" type="submit" disabled={busy}>Проверить правила</button>
        {hint < archiveHints.length - 1 && <button type="button" onClick={() => setHint(hint + 1)}>
          {["Подсказка", "Конкретнее", "Полный разбор"][hint + 1]}
        </button>}
      </div>
    </form>
    {hint >= 0 && <p role="status">{archiveHints[hint]}</p>}
    {result && <>
      <h2>{solved ? "Все проверки прошли" : "В правилах есть расхождения"}</h2>
      <p role="status">{result.filter(({ passed }) => passed).length} из {result.length} решений совпали с политикой.</p>
      <ul className="archive-log" aria-label="Журнал решений">
        {result.map((item) => <li key={item.id}>
          <b>{item.passed ? "Совпало" : "Нужно исправить"}</b> · {item.actor} · {item.operation} · {item.granted ? "Разрешено" : "Отказано"}
        </li>)}
      </ul>
    </>}
    {solved && <>
      <h2>Как закрыть лишний доступ</h2>
      <p>Проверяйте роль, действие и принадлежность объекта при каждом защищённом запросе. Если разрешающее правило не совпало, возвращайте отказ.</p>
      <pre className="mission-log">решение = правило(роль, действие, владелец, состояние){'\n'}если решение отсутствует → отказ</pre>
      <p>Защитник сопоставляет роль пользователя, действие и результат. В журнале достаточно идентификатора операции и причины решения.</p>
      <a className="action-link" href="#off-access-matrix">Разобрать матрицу ролей и владельцев</a>
      {saved && <p>Практика сохранена в профиле.</p>}
    </>}
    {(solved || saved) && <PracticeDebrief entry={entry} save={saveNote}
      trail="Сопоставили роли с действиями архива и сравнили решения политики с ожидаемыми исходами."
      event={archiveScenarios.map(({ actor, operation, expected }) => actor + " · " + operation + " · " + (expected ? "разрешено" : "отказано")).join("\n")}
      control="Применяйте отказ по умолчанию и проверяйте роль, действие и принадлежность объекта." />}
  </article>;
}
