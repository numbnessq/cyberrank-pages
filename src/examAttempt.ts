import type { Lesson } from "./course.ts";
import { questionBank, routeProbe } from "./routeQuestions.ts";

export type ExamQuestion = {
  id: string;
  prompt: string;
  options: { id: string; text: string }[];
  correct: string;
  explanation: string;
};

export type ExamAttempt = {
  version: 1;
  id: string;
  question: string;
  order: string[];
  used: string[];
  answer: string | null;
  retryAt: number;
};

export const EXAM_RETRY_MS = 5 * 60 * 1000;

export function optionId(text: string) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return "option-" + (hash >>> 0).toString(36);
}

export function makeQuestion(
  id: string, prompt: string, choices: string[], key: number, explanation: string,
): ExamQuestion {
  return {
    id,
    prompt,
    options: choices.map((text) => ({ id: optionId(text), text })),
    correct: optionId(choices[key]),
    explanation,
  };
}

export function examPool(lesson: Lesson): ExamQuestion[] {
  const primary = makeQuestion(
    lesson.id + ":exam:1",
    lesson.exam,
    lesson.choices,
    lesson.key,
    lesson.intro,
  );
  const extra = questionBank[lesson.id]?.exam ?? [];
  return [primary, ...extra.map((item, index) => {
    const probe = routeProbe(item, index);
    return makeQuestion(lesson.id + ":exam:" + (index + 2), probe.prompt, probe.choices, probe.key, probe.why);
  })];
}

export function validExamAttempt(value: unknown): value is ExamAttempt {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Partial<ExamAttempt>;
  const tokens = (values: unknown, limit: number): values is string[] =>
    Array.isArray(values) && values.length > 0 && values.length <= limit &&
    new Set(values).size === values.length &&
    values.every((token) => typeof token === "string" && token.length > 0 && token.length <= 100);
  return entry.version === 1 && typeof entry.id === "string" && entry.id.length > 0 && entry.id.length <= 100 &&
    typeof entry.question === "string" && tokens(entry.order, 8) && entry.order.length >= 2 &&
    tokens(entry.used, 100) && entry.used.includes(entry.question) &&
    (entry.answer === null || (typeof entry.answer === "string" && entry.order.includes(entry.answer))) &&
    typeof entry.retryAt === "number" && Number.isSafeInteger(entry.retryAt) &&
    entry.retryAt >= 0 && entry.retryAt <= 8.64e15;
}

export function currentExam(attempt: ExamAttempt | undefined, pool: ExamQuestion[]) {
  return pool.find((question) => question.id === attempt?.question &&
    question.options.length === attempt.order.length &&
    attempt.order.every((id) => question.options.some((option) => option.id === id)));
}

export function startExam(
  previous: ExamAttempt | undefined,
  pool: ExamQuestion[],
  now: number,
  id: string,
  random = Math.random,
): ExamAttempt | undefined {
  if (!pool.length) return undefined;
  const current = currentExam(previous, pool);
  if (previous && current && (previous.answer === null || previous.answer === current.correct || previous.retryAt > now)) {
    return previous;
  }
  const used = previous?.used.filter((id) => pool.some((question) => question.id === id)) ?? [];
  const eligible = pool.filter((question) => !used.includes(question.id));
  const candidates = !previous ? pool.slice(0, 1) : eligible.length ? eligible : pool;
  const question = candidates[Math.floor(random() * candidates.length)];
  const order = question.options.map((option) => option.id);
  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return {
    version: 1, id, question: question.id, order,
    used: eligible.length ? [...used, question.id] : [question.id],
    answer: null, retryAt: 0,
  };
}

export function submitExam(
  attempt: ExamAttempt | undefined,
  pool: ExamQuestion[],
  id: string,
  answer: string,
  now: number,
): ExamAttempt | undefined {
  if (!attempt || attempt.id !== id || attempt.answer !== null || !attempt.order.includes(answer)) return attempt;
  const question = currentExam(attempt, pool);
  if (!question) return attempt;
  const exhausted = pool.every((candidate) => attempt.used.includes(candidate.id));
  return {
    ...attempt,
    answer,
    retryAt: exhausted && question.correct !== answer ? now + EXAM_RETRY_MS : 0,
  };
}
