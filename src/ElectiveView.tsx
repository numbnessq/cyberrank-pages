import { useState } from "react";
import { electiveLessons, electivePaths } from "./electives";
import { electivePractice } from "./electivePractice";
import { PuzzleForm } from "./PuzzleForm";
import { PracticeDebrief } from "./PracticeDebrief";
import { available, type Profile } from "./model";
import { exportPracticeNotes, type PracticeEntry, type PracticeJournal } from "./practiceJournal";
import type { Lesson } from "./course";
import { writeupFields, type CtfRuns } from "./ctf";
import "./electives.css";

export function ElectiveMap({ profile, start, target }: { profile: Profile; start: (lesson: Lesson) => void; target?: string }) {
  return <section className="elective-map" aria-labelledby="elective-title">
    <h2 id="elective-title">Дополнительные направления</h2>
    <div className="elective-branches">
      {Object.entries(electivePaths).map(([id, path]) => <section key={id} aria-label={path.name}>
        <h3>{path.name}</h3>
        <p>{path.purpose}</p>
        <ol>
          {electiveLessons.filter((lesson) => lesson.id.startsWith("elective-" + id + "-")).map((lesson) => {
            const done = profile.completed.includes(lesson.id);
            return <li key={lesson.id} aria-current={target === lesson.id ? "step" : undefined}>
              {done || available(lesson.requires, profile) ? <a href={"#" + lesson.id} onClick={(event) => {
                if (!profile.name) { event.preventDefault(); start(lesson); }
              }}>{lesson.title}</a> : <span>{lesson.title}</span>}
              <small>{done ? "Пройдено" : available(lesson.requires, profile) ? "Доступно" : "После предыдущей темы"}</small>
            </li>;
          })}
        </ol>
        <h4>Практика</h4>
        <ul>{electivePractice.filter(({ path }) => path === id).map((item) => <li key={item.id}>
          <a href={"#" + item.id}>{item.title}</a>{profile.practiceJournal?.entries[item.id] && <small>Решено</small>}
        </li>)}</ul>
      </section>)}
    </div>
  </section>;
}

export function ElectivePracticeView({ item, entry, save }: {
  item: (typeof electivePractice)[number]; entry?: PracticeEntry; save: (value?: string) => Promise<boolean>;
}) {
  const [solved, setSolved] = useState(false);
  return <article className="assessment entry-mission">
    <a className="back" href="#tree">← К карте навыков</a>
    <h1>{item.title}</h1>
    <PuzzleForm puzzle={item.puzzle} solved={solved || !!entry} showExplanation={false} onSolved={() => { setSolved(true); void save(); }} />
    {(solved || entry) && <PracticeDebrief entry={entry} save={save} trail={item.trail} event={item.puzzle.log.join("\n")} control={item.control} />}
  </article>;
}

export function Notes({ journal, ctf, label }: { journal?: PracticeJournal; ctf?: CtfRuns; label: (id: string) => string }) {
  const ctfEntries = Object.entries(ctf ?? {}).flatMap(([run, value]) => Object.entries(value?.tasks ?? {}).flatMap(([id, task]) => {
    if (!task.writeup || task.solvedAt === undefined) return [];
    const note = writeupFields.filter(([key]) => task.writeup![key].trim())
      .map(([key, title]) => title + ": " + task.writeup![key]).join("\n");
    return note ? [[run + "/" + id, { doneAt: task.solvedAt, note }] as const] : [];
  }));
  const merged: PracticeJournal = { version: 1, entries: { ...journal?.entries, ...Object.fromEntries(ctfEntries) } };
  const title = (id: string) => id.includes("/") ? "CTF · " + id : label(id);
  const entries = Object.entries(merged.entries).filter(([, entry]) => entry.note);
  function download() {
    const url = URL.createObjectURL(new Blob([exportPracticeNotes(merged, title)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "cyberrank-writeups.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="reference-panel">
    <h2>Мои разборы</h2>
    {entries.length ? <>
      <button onClick={download}>Экспорт в Markdown</button>
      {entries.map(([id, entry]) => <details key={id}><summary>{title(id)}</summary><p className="practice-note">{entry.note}</p></details>)}
    </> : <p>Пока нет заметок. Запишите свой вывод после решения практического задания.</p>}
  </section>;
}
