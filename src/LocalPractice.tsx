import { useState } from "react";
import { localPractice } from "./localPracticeData";
import { ctfSets } from "./ctf";
import { downloadReference } from "./practiceReference";
import "./localPractice.css";

const files = [
  ["student.py", "Шаблон Python"],
  ["fixtures.json", "Стартовые данные"],
  ["check.py", "Проверка решений"],
  ["README.md", "Инструкция Windows и Linux"],
];
const ctfTasks = new Set<string>(Object.values(ctfSets).flatMap(({ tasks }) => [...tasks]));
export const practiceFolder = import.meta.env.BASE_URL + "labs/";

export function PracticeFiles() {
  return <ul className="lab-resources" aria-label="Стартовые файлы Python">
    {files.map(([file, label]) => <li key={file}><a className="action-link" href={practiceFolder + file} download>{label}</a></li>)}
  </ul>;
}

export function LocalPractice({ initialExercise }: { initialExercise?: string }) {
  const [category, setCategory] = useState("");
  const [level, setLevel] = useState("");
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const categories = [...new Set(localPractice.map((exercise) => exercise.category))];
  const levels = [...new Set(localPractice.map((exercise) => exercise.level))];
  const selected = localPractice.find(({ id }) => id === initialExercise);
  const visible = selected ? [selected] : localPractice.filter((exercise) => (!category || exercise.category === category) && (!level || exercise.level === level));
  const folder = practiceFolder;
  return (
    <article className="assessment input-lab">
      <h2>Локальные задания на Python</h2>
      <p>Напишите функцию и запустите проверку на нескольких наборах данных. Сайт показывает условия и файлы, локальные результаты ведутся отдельно от OVR.</p>
      <a className="action-link" href="#ctf">Открыть личный CTF</a>
      <PracticeFiles />
      {!selected && <div className="practice-filters">
        <label className="case-field">Категория
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Все категории</option>
            {categories.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
        <label className="case-field">Сложность
          <select value={level} onChange={(event) => setLevel(event.target.value)}>
            <option value="">Любая сложность</option>
            {levels.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
      </div>}
      {!selected && <p role="status">Найдено заданий: {visible.length}</p>}
      <div className="reference-list">
        {visible.map((exercise) => (
          <details key={exercise.id} open={initialExercise === exercise.id || undefined}>
            <summary><b>{exercise.title}</b> · {exercise.level}</summary>
            <p>{exercise.task}</p>
            <p><a className="action-link" href={"#" + exercise.lesson}>Открыть связанный урок</a></p>
            <p>Функция <code>{exercise.fn}</code> в <code>student.py</code>.</p>
            <pre className="lab-evidence"><code>{["py student.py " + exercise.id, "py check.py " + exercise.id].join("\n")}</code></pre>
            {exercise.category === "Составные сценарии" && (
              <p><a className="action-link" href={folder + "README.md"} download>Скачать шаблон разбора</a></p>
            )}
            {exercise.hints.map((hint, index) => (
              <details key={hint}><summary>Подсказка {index + 1}</summary><p>{hint}</p></details>
            ))}
            {ctfTasks.has(exercise.id) ? <p><a href={"#ctf/" + exercise.id}>Открыть задачу и разбор в личном CTF</a></p> :
              <details>
                <summary>Разбор после решения</summary>
                {unlocked.includes(exercise.id) ? <>
                  <p>{exercise.reasoning}</p>
                  <button onClick={() => void downloadReference(exercise.id)}>Скачать reference.py</button>
                </> : <button onClick={() => setUnlocked([...unlocked, exercise.id])}>Отказаться от самостоятельного решения</button>}
              </details>}
          </details>
        ))}
      </div>
    </article>
  );
}
