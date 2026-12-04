import { useState } from "react";
import type { PracticeEntry } from "./practiceJournal";

export function PracticeDebrief({ entry, save, trail, event, control }: {
  entry?: PracticeEntry; save: (value: string) => Promise<boolean>; trail: string; event: string; control: string;
}) {
  const [notice, setNotice] = useState("");
  return <section className="practice-debrief">
    <h2>Что произошло</h2>
    <dl><dt>Цепочка действий</dt><dd>{trail}</dd><dt>Как это видно в журнале</dt><dd><pre className="mission-log">{event}</pre></dd>
      <dt>Что проверить или исправить</dt><dd>{control}</dd></dl>
    <form onSubmit={async (event) => {
      event.preventDefault();
      const value = new FormData(event.currentTarget).get("note");
      if (typeof value === "string") setNotice(await save(value) ? "Заметка сохранена." : "Не удалось сохранить заметку.");
    }}>
      <label>Личная заметка<textarea name="note" maxLength={1200} rows={4} defaultValue={entry?.note} /></label>
      <button className="secondary">Сохранить заметку</button>
      {notice && <p role="status">{notice}</p>}
    </form>
  </section>;
}
