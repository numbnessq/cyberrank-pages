import { WebPractice } from "./WebPractice";
import { useState } from "react";
import { ShieldCheck, Target } from "lucide-react";
import { lessons, type Lesson } from "./course";
import {
  careerCases,
  careerReady,
  careerRoutes,
  foundationLab,
  foundationSkills,
} from "./careers";
import { specialties, qualified } from "./specialties";
import { CaseView } from "./CaseView";
import { PracticeDebrief } from "./PracticeDebrief";
import type { Profile } from "./model";

function SkillChecklist({
  ids,
  profile,
}: {
  ids: readonly string[];
  profile: Profile;
}) {
  return (
    <ul>
      {ids.map((id) => (
        <li key={id}>
          <small>
            {profile.completed.includes(id) ? "Зачтено" : "К изучению"}
          </small>{" "}
          {lessons.find((lesson) => lesson.id === id)?.title}
        </li>
      ))}
    </ul>
  );
}

export function Specializations({
  p,
  choose,
  record,
  start,
  saveNote,
}: {
  p: Profile;
  choose: (id: string) => void;
  start: (lesson: Lesson) => void;
  record: (id: string) => Promise<boolean>;
  saveNote: (id: string, value: string) => Promise<boolean>;
}) {
  const [mission, setMission] = useState("");
  const ready = careerReady(p);
  const count =
    foundationSkills.filter((id) => p.completed.includes(id)).length +
    Number(!!p.labBadges?.includes(foundationLab));
  return (
    <>
      <h1>Специализации</h1>
      <section className="career-foundation">
        <h2>Общая подготовка</h2>
        <p>
          {ready
            ? "Обе карьерные ветки открыты. Можно пройти каждую и менять специализацию на карточке."
            : "Зачтите пять тем в Академии или на входной диагностике и завершите практикум по трафику."}
        </p>
        <progress aria-label="Общая подготовка" max={6} value={count} />
        <small>{count} из 6 требований</small>
        <details>
          <summary>Требования к общей подготовке</summary>
          <SkillChecklist ids={foundationSkills} profile={p} />
          <p>
            Практикум «Почему страница не открылась?» ·{" "}
            {p.labBadges?.includes(foundationLab) ? "зачтён" : "к прохождению"}
          </p>
        </details>
        {!ready && (
          <div className="career-links">
            <a href="#academy">Академия</a>
            <a href="#exams">Входная диагностика</a>
            <a href="#labs">Лаборатории</a>
          </div>
        )}
      </section>
      <div className="career-grid">
        {careerRoutes.map((route) => {
          const Icon = route.icon === "shield" ? ShieldCheck : Target;
          const canPractice =
            ready && route.skills.every((id) => p.completed.includes(id));
          const passed = p.labBadges?.includes(route.lab);
          const caseFile = careerCases.find((c) => c.id === route.lab)!;
          return (
            <section className={"career-card " + route.id} key={route.id}>
              <Icon aria-hidden="true" size={27} />
              <small>
                {p.specialization === route.id
                  ? "На карточке"
                  : !ready
                    ? "Закрыто"
                    : passed
                      ? "Пройдено"
                      : "Открыто"}
              </small>
              <h2>{route.name}</h2>
              <h3>{route.focus}</h3>
              <p>{route.description}</p>
              <SkillChecklist ids={route.skills} profile={p} />
              <p>
                {route.labName} · {passed ? "зачтено" : "итоговый практикум"}
              </p>
              <div className="career-actions">
                <button
                  disabled={!canPractice}
                  aria-expanded={canPractice && mission === route.id}
                  onClick={() =>
                    setMission(mission === route.id ? "" : route.id)
                  }
                >
                  {mission === route.id && canPractice
                    ? "Свернуть практикум"
                    : "Открыть практикум"}
                </button>
                <button
                  disabled={
                    !qualified(p, route) || p.specialization === route.id
                  }
                  onClick={() => choose(route.id)}
                >
                  Выбрать {route.name}
                </button>
              </div>
              {canPractice && mission === route.id && (
                <>
                  <CaseView c={caseFile} credited={!!passed} record={() => record(route.lab)} />
                  {passed && <PracticeDebrief entry={p.practiceJournal?.entries[route.lab]}
                    save={(value) => saveNote(route.lab, value)} trail={caseFile.explain}
                    event={caseFile.events.join("\n")} control={caseFile.check} />}
                </>
              )}
            </section>
          );
        })}
      </div>
      <WebPractice profile={p} record={record} start={start} saveNote={saveNote} />
      <section className="career-foundation">
        <h2>Дополнительная практика</h2>
        <p>
          На DUCKERZ начните с категории «Форензика». После задания запишите,
          какие артефакты подтвердили ваш вывод.
        </p>
        <div className="career-links">
          <a
            href="https://duckerz.ru/"
            target="_blank"
            rel="noopener noreferrer"
          >
            DUCKERZ · внешняя площадка
          </a>
        </div>
      </section>
      <details className="career-foundation">
        <summary>Другие специализации</summary>
        <div className="award-grid">
          {specialties
            .filter((s) => !careerRoutes.some((route) => route.id === s.id))
            .map((s) => (
              <section key={s.id}>
                <h2>{s.name}</h2>
                <SkillChecklist ids={s.skills} profile={p} />
                <p>
                  {s.labName} ·{" "}
                  {p.labBadges?.includes(s.lab) ? "зачтено" : "к прохождению"}
                </p>
                <button
                  disabled={!qualified(p, s) || p.specialization === s.id}
                  onClick={() => choose(s.id)}
                >
                  {p.specialization === s.id
                    ? "На карточке"
                    : "Выбрать специализацию"}
                </button>
              </section>
            ))}
        </div>
      </details>
    </>
  );
}
