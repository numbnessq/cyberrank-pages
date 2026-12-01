import { useState } from "react";
import { ExternalLink, Grid2X2 } from "lucide-react";
import { attackLessons } from "./attackCurriculum";
import { enterpriseTactics, enterpriseVersion } from "./attackTactics";
import { available, type Profile } from "./model";
import type { Lesson } from "./course";

export function AttackMatrix({
  profile,
  start,
}: {
  profile: Profile;
  start: (lesson: Lesson) => void;
}) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const shown = enterpriseTactics.filter(({ id, name, label }) =>
    (id + " " + name + " " + label).toLowerCase().includes(term),
  );
  const completed = attackLessons.filter((lesson) =>
    profile.completed.includes(lesson.id),
  ).length;
  return (
    <>
      <h1>MITRE ATT&CK</h1>
      <p className="subtitle">
        Enterprise v{enterpriseVersion} · 15 тактик и учебный маршрут из 10
        уроков
      </p>
      <section className="career-foundation">
        <h2>
          <Grid2X2 size={20} aria-hidden="true" /> Карта тактик Enterprise
        </h2>
        <p>
          Выберите тактику, чтобы сопоставить её с телеметрией и перейти к
          уроку. Полный перечень техник и подтехник доступен у MITRE.
        </p>
        <label className="case-field">
          Найти тактику{" "}
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Например, TA0112 или Stealth"
          />
        </label>
        <div className="attack-grid">
          {shown.map((tactic) => (
            <details key={tactic.id} className="attack-cell">
              <summary>
                <small>{tactic.id}</small>
                <b>{tactic.label}</b>
                <span>{tactic.name}</span>
              </summary>
              <p>Телеметрия для проверки · {tactic.evidence}</p>
              <button
                disabled={
                  !available(
                    attackLessons.find((lesson) => lesson.id === tactic.lesson)!
                      .requires,
                    profile,
                  ) && !profile.completed.includes(tactic.lesson)
                }
                onClick={() =>
                  start(
                    attackLessons.find(
                      (lesson) => lesson.id === tactic.lesson,
                    )!,
                  )
                }
              >
                Открыть связанный урок
              </button>
              <a
                href={"https://attack.mitre.org/tactics/" + tactic.id + "/"}
                target="_blank"
                rel="noopener noreferrer"
              >
                Карточка MITRE <ExternalLink size={13} aria-hidden="true" />
              </a>
            </details>
          ))}
        </div>
        {!shown.length && (
          <p role="status">Тактики с таким названием не найдены.</p>
        )}
        <p>
          <a
            className="action-link"
            href="https://attack.mitre.org/matrices/enterprise/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Оригинальная матрица с техниками{" "}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        </p>
      </section>
      <section>
        <h2>Учебный маршрут</h2>
        <p>
          {completed} из {attackLessons.length} уроков зачтено. Знакомые темы
          можно подтвердить на{" "}
          <a className="action-link" href="#exams">
            входной диагностике
          </a>
          .
        </p>
        <div className="course-list">
          {attackLessons.map((lesson) => {
            const done = profile.completed.includes(lesson.id);
            const open = available(lesson.requires, profile);
            return (
              <button
                key={lesson.id}
                disabled={!done && !open}
                onClick={() => start(lesson)}
              >
                <b>{lesson.title}</b>
                <span>
                  {done
                    ? "Зачтено"
                    : open
                      ? "Начать"
                      : "Нужен предыдущий навык"}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}
