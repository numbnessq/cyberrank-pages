import { useState } from "react";
import { useCatalog } from "./Catalog";
import { StudyGuide } from "./StudyGuide";
import { tracks } from "./course";
import { findLessonStudy } from "./lessonStudy";
import { examplesFor } from "./studyExamples";

export function Reference({ topic }: { topic?: string }) {
  const catalog = useCatalog();
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState<Record<string, boolean>>(() => topic ? { [topic]: true } : {});
  const matches = catalog.filter((lesson) => {
    const study = findLessonStudy(lesson.id);
    const searchText = [lesson.title, lesson.intro, tracks[lesson.track], ...(study ?? []), ...(examplesFor(lesson.id) ?? [])];
    return searchText.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  }).sort((a, b) => Number(b.id === topic) - Number(a.id === topic));
  return (
    <>
      <h1>База знаний</h1>
      <p className="subtitle">Объяснения, схемы и примеры из вашей учебной библиотеки.</p>
      <a className="action-link" href="#glossary">Глоссарий</a>
      <label className="case-field">
        Найти в материалах
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Например, DNS"
        />
      </label>
      <div className="reference-list">
        {matches.map((lesson) => (
          <details key={lesson.id} open={opened[lesson.id]} onToggle={(event) => {
            const open = event.currentTarget.open;
            setOpened((previous) => ({ ...previous, [lesson.id]: open }));
          }}>
            <summary>
              <small>{tracks[lesson.track]}</small> {lesson.title}
            </summary>
            {opened[lesson.id] && <StudyGuide lesson={lesson} />}
          </details>
        ))}
        {!matches.length && <p>Совпадений нет.</p>}
      </div>
    </>
  );
}
