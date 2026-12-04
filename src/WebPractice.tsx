import { useState } from "react";
import { CheckCircle2, FlaskConical } from "lucide-react";
import { careerReady } from "./careers";
import { evaluatePolicy, policyLabs, policyRound, type PolicyLab } from "./policyLabs";
import { webLessons } from "./webAssessment";
import type { Lesson } from "./course";
import type { Profile } from "./model";
import { PracticeDebrief } from "./PracticeDebrief";
import type { PracticeEntry } from "./practiceJournal";

function PolicyExercise({
  lab,
  credited,
  record,
  entry,
  saveNote,
}: {
  lab: PolicyLab;
  credited: boolean;
  record: (id: string) => Promise<boolean>;
  entry?: PracticeEntry;
  saveNote: (value: string) => Promise<boolean>;
}) {
  const [decisions, setDecisions] = useState<Record<string, string>>({});
  const [results, setResults] = useState<ReturnType<typeof evaluatePolicy>>();
  const [busy, setBusy] = useState(false);
  const [round, setRound] = useState(0);
  const exercise = policyRound(lab, round);
  const passed = results?.every((test) => test.passed);
  const label =
    lab.id === "lab-http-evidence"
      ? ["Достаточно", "Недостаточно"]
      : ["Разрешить", "Отклонить"];
  return (
    <div className="policy-exercise">
      <p>{lab.brief}</p>
      <fieldset className="policy-cases">
        <legend>Проверочные случаи</legend>
        {exercise.cases.map((test) => (
          <div className="policy-case" key={test.id}>
            <label>
              {test.input}
              <select
                value={decisions[test.id] ?? ""}
                onChange={(e) => {
                  setDecisions({ ...decisions, [test.id]: e.target.value });
                  setResults(undefined);
                }}
                disabled={busy || !!results}
              >
                <option value="">Выберите решение</option>
                <option value="allow">{label[0]}</option>
                <option value="deny">{label[1]}</option>
              </select>
            </label>
          </div>
        ))}
      </fieldset>
      <button
        className="primary"
        disabled={busy || !!results || !exercise.cases.every((test) => decisions[test.id])}
        onClick={async () => {
          const graded = evaluatePolicy(exercise, decisions);
          setResults(graded);
          if (!graded.every((test) => test.passed)) return;
          setBusy(true);
          try {
            await record(lab.id);
          } finally {
            setBusy(false);
          }
        }}
      >
        Запустить проверку
      </button>
      {results && (
        <p role="status">
          {passed ? "Все проверки пройдены." : "Попытка не зачтена. Проверьте правила и попробуйте новый набор."}
        </p>
      )}
      {results && !passed && (
        <button onClick={() => {
          setRound((previous) => previous + 1);
          setDecisions({});
          setResults(undefined);
        }}>Новый набор</button>
      )}
      {credited && (
        <p className="policy-earned">
          <CheckCircle2 size={16} /> Практикум зачтён
        </p>
      )}
      {results?.every((test) => test.passed) && (
        <ul>
          {results.map((test) => (
            <li key={test.id}>{test.reason}</li>
          ))}
        </ul>
      )}
      {(passed || (credited && !results)) && <PracticeDebrief entry={entry} save={saveNote}
        trail={passed ? "Вы сопоставили сведения для каждого случая с правилом и получили ожидаемые решения." : "Ниже разобран стартовый набор этого практикума."}
        event={exercise.cases.map(({ id, input, reason }) => `${id} · ${input}\n${reason}`).join("\n")}
        control="Повторите проверку на другом наборе: проверьте штатный случай, отказ и отсутствие изменения данных при отказе." />}
    </div>
  );
}

export function WebPractice({
  profile,
  record,
  start,
  saveNote,
}: {
  profile: Profile;
  start: (lesson: Lesson) => void;
  record: (id: string) => Promise<boolean>;
  saveNote: (id: string, value: string) => Promise<boolean>;
}) {
  const [selected, setSelected] = useState("");
  const done = policyLabs.filter((lab) =>
    profile.labBadges?.includes(lab.id),
  ).length;
  return (
    <section className="career-foundation web-practice">
      <h2>
        <FlaskConical size={22} /> Практика Red Team
      </h2>
      <p>
        {done} из {policyLabs.length} практикумов зачтено. Пройдите или зачтите
        связанные уроки, затем проверьте решения на учебных данных.
      </p>
      <div className="policy-list">
        {policyLabs.map((lab) => {
          const lesson = webLessons.find((item) => item.id === lab.lesson)!;
          const ready =
            careerReady(profile) && profile.completed.includes(lab.lesson);
          const open = ready && selected === lab.id;
          return (
            <section className="policy-module" key={lab.id}>
              <h3>{lab.title}</h3>
              <p>Теория · {lesson.title}</p>
              <div className="career-actions">
                <button
                  disabled={
                    !careerReady(profile) ||
                    (!profile.completed.includes(lesson.id) &&
                      !profile.completed.includes(lesson.requires!))
                  }
                  onClick={() => start(lesson)}
                >
                  Открыть урок
                </button>
                <button
                  aria-expanded={open}
                  disabled={!ready}
                  onClick={() => setSelected(open ? "" : lab.id)}
                >
                  {open ? "Свернуть" : "Открыть лабораторию"}
                </button>
              </div>
              <small>
                {profile.labBadges?.includes(lab.id)
                  ? "Зачтено"
                  : !careerReady(profile)
                    ? "Нужна общая подготовка"
                    : !ready
                      ? "Нужен зачёт урока"
                      : "Доступно"}
              </small>
              {open && (
                <PolicyExercise
                  lab={lab}
                  credited={!!profile.labBadges?.includes(lab.id)}
                  record={record}
                  entry={profile.practiceJournal?.entries[lab.id]}
                  saveNote={(value) => saveNote(lab.id, value)}
                />
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}
