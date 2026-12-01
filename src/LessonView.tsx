import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { StudyGuide } from "./StudyGuide";
import { currentExam, examPool, type ExamAttempt } from "./examAttempt";
import { tracks, type Lesson } from "./course";

export function LessonView({ lesson, attempt, begin, finish }: {
  lesson: Lesson;
  attempt?: ExamAttempt;
  begin: () => Promise<void>;
  finish: (attemptId: string, answerId: string, errors: string[]) => Promise<void>;
}) {
  const [practice, setPractice] = useState(false);
  const [showStudy, setShowStudy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [now, setNow] = useState(Date.now);
  const heading = useRef<HTMLHeadingElement>(null);
  const pool = examPool(lesson);
  const exam = !showStudy && attempt ? currentExam(attempt, pool) : undefined;
  const step = exam ? 2 : Number(practice);
  const seconds = Math.max(0, Math.ceil(((attempt?.retryAt ?? 0) - now) / 1000));

  useLayoutEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step, attempt?.id, attempt?.answer]);

  useEffect(() => {
    if (!attempt?.retryAt) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= attempt.retryAt) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [attempt?.retryAt]);

  async function beginAttempt() {
    if (busy) return;
    setBusy(true);
    try {
      await begin();
      setShowStudy(false);
      setError("");
    } finally {
      setBusy(false);
    }
  }

  function practiceAnswer(index: number) {
    if (index === lesson.correct) {
      void beginAttempt();
      return;
    }
    setMistakes((previous) => [
      ...previous,
      lesson.answers[index] + " — правильный ответ: " + lesson.answers[lesson.correct] + ". " + lesson.feedback,
    ]);
    setError(lesson.feedback);
  }

  async function submitAnswer(id: string) {
    if (busy || !attempt || attempt.answer !== null) return;
    setBusy(true);
    try {
      await finish(attempt.id, id, mistakes);
    } finally {
      setBusy(false);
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
      {exam && attempt ? (
        attempt.answer === null ? (
          <>
            <h2 ref={heading} tabIndex={-1}>{exam.prompt}</h2>
            <p className="study-context">Один ответ на попытку. Разбор откроется после ответа.</p>
            <div className="options">
              {attempt.order.map((id) => (
                <button key={id} disabled={busy} onClick={() => void submitAnswer(id)}>
                  {exam.options.find((item) => item.id === id)?.text}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <h2 ref={heading} tabIndex={-1}>{attempt.answer === exam.correct ? "Попытка зачтена" : "Попытка не зачтена"}</h2>
            <p className="study-feedback">
              <strong>Разбор ответа</strong>
              {exam.options.find((item) => item.id === exam.correct)?.text}. {exam.explanation}
            </p>
            {attempt.answer !== exam.correct && (
              <>
                {seconds > 0 && <p>Пауза до новой попытки: {seconds} с.</p>}
                <button className="primary" disabled={busy || seconds > 0} onClick={() => void beginAttempt()}>
                  Начать новую попытку
                </button>
              </>
            )}
            <button onClick={() => {
              setShowStudy(true);
              setPractice(false);
            }}>Вернуться к материалу</button>
          </>
        )
      ) : practice ? (
        <>
          <h2 ref={heading} tabIndex={-1}>{lesson.exercise}</h2>
          <p className="study-context">{lesson.example}</p>
          <div className="options">
            {lesson.answers.map((option, index) => (
              <button disabled={busy} key={option} onClick={() => practiceAnswer(index)}>{option}</button>
            ))}
          </div>
          <p role="status" className={error ? "study-feedback study-error" : undefined}>{error}</p>
          <details className="study-recap">
            <summary>Открыть объяснение и схему</summary>
            <StudyGuide lesson={lesson} />
          </details>
        </>
      ) : (
        <>
          <StudyGuide lesson={lesson} />
          {lesson.reading && (
            <p className="study-source">
              <a className="action-link" href={lesson.reading.url} target="_blank" rel="noopener noreferrer">
                {lesson.reading.label}
              </a>
            </p>
          )}
          <button className="primary" onClick={() => setPractice(true)}>Перейти к практике</button>
        </>
      )}
    </article>
  );
}
