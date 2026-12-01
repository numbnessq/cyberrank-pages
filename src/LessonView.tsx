import { useLayoutEffect, useRef, useState } from "react";
import { StudyGuide } from "./StudyGuide";
import { findLessonStudy } from "./lessonStudy";
import { tracks, type Lesson } from "./course";

export function LessonView({
  lesson,
  finish,
}: {
  lesson: Lesson;
  finish: (errors: string[]) => void;
}) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [mistakes, setMistakes] = useState<string[]>([]);
  const question = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    if (step > 0) question.current?.focus();
  }, [step]);

  function answer(index: number) {
    const practice = step === 1;
    const correct = practice ? lesson.correct : lesson.key;
    const options = practice ? lesson.answers : lesson.choices;
    const hint = practice
      ? lesson.feedback
      : (findLessonStudy(lesson.id)?.[5] ?? lesson.intro);

    if (index !== correct) {
      setMistakes((previous) => [
        ...previous,
        options[index] + " — правильный ответ: " + options[correct] + ". " + hint,
      ]);
      setError(hint);
      return;
    }
    if (practice) {
      setError("");
      setStep(2);
    } else {
      finish(mistakes);
    }
  }

  return (
    <article className="reader lesson-reader">
      <small>{tracks[lesson.track]} / Занятие</small>
      <h1>{lesson.title}</h1>
      <ol className="study-progress" aria-label="Этапы урока">
        {["Разбор", "Практика", "Экзамен"].map((stage, index) => (
          <li key={stage} aria-current={step === index ? "step" : undefined}>
            <span aria-hidden="true">{index + 1}</span> {stage}
          </li>
        ))}
      </ol>
      {step === 0 ? (
        <>
          <StudyGuide lesson={lesson} />
          {lesson.reading && (
            <p className="study-source">
              <a
                className="action-link"
                href={lesson.reading.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {lesson.reading.label}
              </a>
            </p>
          )}
          <button className="primary" onClick={() => setStep(1)}>
            Перейти к практике
          </button>
        </>
      ) : (
        <>
          <h2 ref={question} tabIndex={-1}>{step === 1 ? lesson.exercise : lesson.exam}</h2>
          {step === 2 && (
            <p className="study-feedback">
              <strong>Разбор практики</strong>
              {lesson.feedback}
            </p>
          )}
          {step === 1 && <p className="study-context">{lesson.example}</p>}
          <div className="options">
            {(step === 1 ? lesson.answers : lesson.choices).map((option, index) => (
              <button key={option} onClick={() => answer(index)}>
                {option}
              </button>
            ))}
          </div>
          <p role="status" className={error ? "study-feedback study-error" : undefined}>{error}</p>
          <details className="study-recap" key={step}>
            <summary>Открыть объяснение и схему</summary>
            <StudyGuide lesson={lesson} />
          </details>
        </>
      )}
    </article>
  );
}
