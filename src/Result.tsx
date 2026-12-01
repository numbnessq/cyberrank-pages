import { useCatalog } from "./Catalog";
import { Award } from "lucide-react";
import { type Lesson } from "./course";
import { ratings, available, type Profile } from "./model";
import { frameFor } from "./collection";
export type Outcome = {
  before: Profile;
  after: Profile;
  lesson: Lesson;
  errors: string[];
};
export function Result({ value: v }: { value: Outcome }) {
  const a = ratings(v.before),
    b = ratings(v.after),
    t = v.lesson.track;
  const unlocked = useCatalog().filter(
    (l) => !available(l.requires, v.before) && available(l.requires, v.after),
  );
  return (
    <article className="result">
      <Award size={44} />
      <p>Экзамен завершён</p>
      <h1>{v.lesson.title}</h1>
      <div className="result-numbers">
        <div>
          <small>Опыт</small>
          <b>+{b.xp - a.xp} XP</b>
        </div>
        <div>
          <small>{t}</small>
          <b>
            {a.values[t]} → {b.values[t]}
          </b>
        </div>
        <div>
          <small>OVR</small>
          <b>
            {a.ovr} → {b.ovr}
          </b>
        </div>
      </div>
      {b.level > a.level && (
        <p className="milestone">Новый уровень · {b.level}</p>
      )}
      {!a.xp && b.xp > 0 && (
        <p className="milestone">Достижение · Первый подтверждённый навык</p>
      )}
      {unlocked.map((l) => (
        <p className="milestone" key={l.id}>
          Открыт навык · {l.title}
        </p>
      ))}
      {frameFor(b.ovr) !== frameFor(a.ovr) && (
        <p className="milestone">Новая рамка · {frameFor(b.ovr).name}</p>
      )}
      <h2>Разбор ответов</h2>
      {v.errors.length ? (
        <ul>
          {v.errors.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      ) : (
        <p>Все ответы верны с первой попытки.</p>
      )}
      <a className="action-link" href="#home">
        В центр подготовки →
      </a>
    </article>
  );
}
