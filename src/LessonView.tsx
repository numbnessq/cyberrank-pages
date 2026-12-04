import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { StudyGuide } from "./StudyGuide";
import { lessonIssueLink, lessonSources } from "./lessonSources";
import { examBankExhausted, examPool, examRounds, examResult, type ExamAttempt } from "./examAttempt";
import { tracks, type Lesson } from "./course";
import { readableChoices } from "./distractors";

export function LessonView({ lesson, attempt, revealed, begin, finish, initialStage, roomExamHref, roomTheoryHref }: {
  lesson: Lesson;
  attempt?: ExamAttempt;
  revealed: readonly string[];
  begin: () => Promise<void>;
  finish: (attemptId: string, questionId: string, answer: string, errors: string[]) => Promise<void>;
  initialStage?: "practice" | "exam";
  roomExamHref?: string;
  roomTheoryHref?: string;
}) {
  const [practice, setPractice] = useState(initialStage === "practice");
  const [practicePassed, setPracticePassed] = useState(false);
  const [showStudy, setShowStudy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [now, setNow] = useState(Date.now);
  const heading = useRef<HTMLHeadingElement>(null);
  const practiceChoices = readableChoices(lesson.answers, lesson.correct);
  const pool = examPool(lesson, attempt, revealed);
  const rounds = showStudy ? [] : examRounds(attempt, pool);
  const exam = rounds.length === 2;
  const index = rounds.findIndex(({ round }) => round.answer === null);
  const pending = rounds[index];
  const result = examResult(attempt, pool);
  const exhausted = examBankExhausted(attempt, pool);
  const step = exam || initialStage === "exam" ? 2 : Number(practice);
  const seconds = Math.max(0, Math.ceil(((attempt?.retryAt ?? 0) - now) / 1000));

  useLayoutEffect(() => {
    if (step > 0) heading.current?.focus();
  }, [step, attempt?.id, index]);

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
      if (initialStage === "practice") {
        setError("");
        setPracticePassed(true);
        return;
      }
      void beginAttempt();
      return;
    }
    setMistakes((previous) => [
      ...previous,
      practiceChoices[index] + " — правильный ответ: " + practiceChoices[lesson.correct] + ". " + lesson.feedback,
    ]);
    setError(lesson.feedback);
  }

  async function submitAnswer(id: string) {
    if (busy || !attempt || !pending) return;
    setBusy(true);
    try {
      await finish(attempt.id, pending.question.id, id, mistakes);
    } finally {
      setBusy(false);
    }
  }
  function submitInput(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const answer = new FormData(event.currentTarget).get("answer");
    if (typeof answer === "string" && answer.trim()) void submitAnswer(answer);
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
      {exam ? (
        pending ? (
          <>
            <h2 ref={heading} tabIndex={-1}>{pending.question.prompt}</h2>
            <p className="study-context" aria-live="polite">Задание {index + 1} из {rounds.length}. Для зачёта нужны оба ответа. Разбор откроется после завершения.</p>
            {pending.question.input ? (
              <form key={pending.question.id} onSubmit={submitInput}>
                <pre className="lab-evidence">{pending.question.input.evidence}</pre>
                <label className="case-field">{pending.question.input.label}
                  <input name="answer" required maxLength={60} pattern="[A-Za-z0-9.\/ ]+" autoComplete="off" spellCheck={false} aria-describedby="exam-format" />
                </label>
                <p id="exam-format" className="study-context">{pending.question.input.format}</p>
                <button className="primary" disabled={busy}>Сохранить ответ</button>
              </form>
            ) : (
            <div className="options">
              {pending.round.order.map((id) => (
                <button key={id} disabled={busy} onClick={() => void submitAnswer(id)}>
                  {pending.question.options.find((item) => item.id === id)?.text}
                </button>
              ))}
            </div>
            )}
          </>
        ) : (
          <>
            <h2 ref={heading} tabIndex={-1}>{result?.errors === 0 ? "Попытка зачтена" : "Попытка не зачтена"}</h2>
            {rounds.map(({ round, question }) => <p className="study-feedback" key={question.id}>
              <strong>{round.answer === question.correct ? "Верно" : "Ошибка"} · {question.prompt}</strong>
              {question.input?.expected ?? question.options.find((item) => item.id === question.correct)?.text}. {question.explanation}
            </p>)}
            {result?.errors !== 0 && (exhausted ? (
              <p role="status">Банк вопросов исчерпан. Новая попытка откроется после добавления заданий.</p>
            ) : (
              <>
                {seconds > 0 && <p>Пауза до новой попытки: {seconds} с.</p>}
                <button className="primary" disabled={busy || seconds > 0} onClick={() => void beginAttempt()}>
                  Начать новую попытку
                </button>
              </>
            ))}
            {roomTheoryHref ? <a className="action-link" href={roomTheoryHref}>Открыть теорию темы</a> : <button onClick={() => {
              setShowStudy(true);
              setPractice(false);
            }}>Вернуться к материалу</button>}
          </>
        )
      ) : practice ? (
        <>
          <h2 ref={heading} tabIndex={-1}>{lesson.exercise}</h2>
          <p className="study-context">{lesson.example}</p>
          <div className="options">
            {practiceChoices.map((option, index) => (
              <button disabled={busy || practicePassed || (exhausted && !result)} key={option} onClick={() => practiceAnswer(index)}>{option}</button>
            ))}
          </div>
          {exhausted && !result && <p role="status">Банк вопросов исчерпан. Новая попытка откроется после добавления заданий.</p>}
          <p role="status" className={error ? "study-feedback study-error" : undefined}>{practicePassed ? "Верно. " + lesson.feedback : error}</p>
          {practicePassed && roomExamHref && <a className="action-link" href={roomExamHref}>К экзаменам комнаты →</a>}
          <details className="study-recap">
            <summary>Открыть объяснение и схему</summary>
            <StudyGuide lesson={lesson} />
          </details>
        </>
      ) : initialStage === "exam" ? (
        <>
          <h2 ref={heading} tabIndex={-1}>Экзамен по теме</h2>
          <p>Для зачёта ответь верно на оба вопроса. Разбор откроется после завершения.</p>
          <button className="primary" disabled={busy || exhausted || seconds > 0} onClick={() => void beginAttempt()}>Начать экзамен</button>
          {exhausted && <p role="status">Банк вопросов исчерпан.</p>}
        </>
      ) : (
        <>
          <StudyGuide lesson={lesson} />
          <div className="study-source">
            {lessonSources(lesson).map(({ label, url }) => <p key={url}>
              <a className="action-link" href={url} target="_blank" rel="noopener noreferrer">{label}</a>
            </p>)}
            <p><a className="action-link" href={lessonIssueLink(lesson)} target="_blank" rel="noopener noreferrer">Сообщить об ошибке в уроке</a></p>
          </div>
          <button className="primary" onClick={() => setPractice(true)}>Перейти к практике</button>
        </>
      )}
    </article>
  );
}
