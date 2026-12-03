import { orientationBank, orientationBlocks, type OrientationQuestion } from "./orientationBank.ts";

export { orientationBank, orientationBlocks };
export const ORIENTATION_SIZE = 40;
export const ORIENTATION_WAIT_MS = 86400000;
const initialLength = orientationBlocks.length * 2;
const byId = new Map(orientationBank.map((question) => [question.id, question]));

type Run = {
  id: string;
  seed: number;
  questions: string[];
  answers: boolean[];
  startedAt: number;
  finishedAt?: number;
};
export type Orientation = { version: 1; skipped?: true; run?: Run; used: string[] };

function randomFrom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function remainingFor(orientation: Orientation | undefined, block: string) {
  return orientationBank.filter((question) => question.block === block && !orientation?.used.includes(question.id));
}

export function orientationAccess(orientation: Orientation | undefined, time: number) {
  const run = orientation?.run;
  if (run && run.finishedAt === undefined) return { state: "resume" } as const;
  if (run?.finishedAt !== undefined && time < run.finishedAt + ORIENTATION_WAIT_MS)
    return { state: "wait", until: run.finishedAt + ORIENTATION_WAIT_MS } as const;
  const possible = orientationBlocks.every(({ id }) => {
    const pool = remainingFor(orientation, id);
    return pool.some((question) => question.core && question.kind === "entry") &&
      pool.some((question) => question.core && question.kind === "choice") &&
      pool.filter((question) => !question.core && question.kind === "choice").length >= 2 &&
      pool.some((question) => !question.core && question.kind === "entry");
  });
  return { state: possible ? "ready" : "exhausted" } as const;
}

export function beginOrientation(
  current: Orientation | undefined, time: number, seed: number, id: string,
): Orientation | undefined {
  if (orientationAccess(current, time).state !== "ready") return current;
  const random = randomFrom(seed);
  const first = orientationBlocks.flatMap((block) => {
    const core = shuffled(remainingFor(current, block.id).filter((question) => question.core), random);
    return [core.find(({ kind }) => kind === "entry")!, core.find(({ kind }) => kind === "choice")!];
  });
  return { version: 1, used: current?.used ?? [], ...(current?.skipped ? { skipped: true } : {}),
    run: { id, seed: seed >>> 0, questions: shuffled(first, random).map(({ id }) => id), answers: [], startedAt: time } };
}

export function skipOrientation(current?: Orientation): Orientation {
  return { version: 1, used: [], ...current, skipped: true };
}

export function orientationQuestion(run: Run | undefined) {
  if (!run || run.finishedAt !== undefined) return undefined;
  return byId.get(run.questions[run.answers.length]);
}

export function orientationOptions(run: Run, question: OrientationQuestion) {
  return question.kind === "choice"
    ? shuffled(question.options, randomFrom((run.seed + orientationBank.indexOf(question) * 2654435761) >>> 0)) : [];
}

function selectFollowups(state: Orientation, run: Run) {
  const random = randomFrom(run.seed ^ 0x9e3779b9);
  const extra = orientationBlocks.flatMap((block) => {
    const score = run.questions.reduce((total, id, index) =>
      total + Number(byId.get(id)?.block === block.id && run.answers[index]), 0);
    const levels = score === 2 ? [3, 3, 2] : score === 1 ? [2, 1, 2] : [1, 1, 1];
    const remaining = shuffled(remainingFor(state, block.id).filter(({ core }) => !core), random);
    const typedSlot = Math.floor(random() * levels.length);
    return levels.map((level, index) => {
      const kind = index === typedSlot ? "entry" : "choice";
      const candidates = remaining.filter((question) => question.kind === kind)
        .sort((a, b) => Math.abs(a.difficulty - level) - Math.abs(b.difficulty - level) || a.difficulty - b.difficulty);
      const next = candidates[0];
      remaining.splice(remaining.indexOf(next), 1);
      return next;
    });
  });
  return shuffled(extra, random).map(({ id }) => id);
}

function isCorrect(question: OrientationQuestion, answer: string | null) {
  if (answer === null) return false;
  if (question.kind === "choice") return question.correct === answer;
  const clean = (value: string) => {
    const text = value.normalize("NFC").trim();
    return question.exact ? text : text.toLowerCase();
  };
  return clean(answer) === clean(question.expected);
}

export function answerOrientation(
  state: Orientation | undefined, runId: string, position: number, answer: string | null, now: number,
): Orientation | undefined {
  const run = state?.run;
  if (!state || !run || run.id !== runId || run.finishedAt !== undefined || run.answers.length !== position) return state;
  const question = orientationQuestion(run);
  if (!question || (answer !== null && (answer.length > 100 ||
      (question.kind === "choice" && !question.options.some(({ id }) => id === answer)) ||
      (question.kind === "entry" && !answer.trim())))) return state;
  const next = { ...run, answers: [...run.answers, isCorrect(question, answer)] };
  if (next.answers.length === initialLength) next.questions = [...next.questions, ...selectFollowups(state, next)];
  if (next.answers.length === ORIENTATION_SIZE) {
    return { ...state, used: [...state.used, ...next.questions],
      run: { ...next, finishedAt: Math.max(now, next.startedAt) } };
  }
  return { ...state, run: next };
}

export function orientationReport(state?: Orientation) {
  const run = state?.run;
  if (run?.finishedAt === undefined) return [];
  return orientationBlocks.map((block) => {
    const correct = run.questions.filter((id, index) => byId.get(id)?.block === block.id && run.answers[index]);
    const manual = correct.filter((id) => byId.get(id)?.kind === "entry").length;
    const level: "confident" | "review" | "start" =
      correct.length >= 4 && manual >= 2 ? "confident" : correct.length >= 2 ? "review" : "start";
    return { ...block, level, correct: correct.length };
  });
}

const isTime = (value: unknown) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
const isQuestionList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= orientationBank.length &&
  new Set(value).size === value.length && value.every((id) => byId.has(id));

export function validOrientation(value: unknown): value is Orientation {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const state = value as Orientation;
  if (state.version !== 1 || (state.skipped !== undefined && state.skipped !== true) || !isQuestionList(state.used)) return false;
  const run = state.run;
  if (run === undefined) return state.skipped === true && state.used.length === 0;
  if (!run || typeof run.id !== "string" || run.id.length < 1 || run.id.length > 100 ||
      !Number.isInteger(run.seed) || run.seed < 0 || run.seed > 4294967295 || !isTime(run.startedAt) ||
      !Array.isArray(run.answers) || !run.answers.every((answer) => typeof answer === "boolean") ||
      !isQuestionList(run.questions) || run.answers.length > run.questions.length ||
      run.questions.length !== (run.answers.length < initialLength ? initialLength : ORIENTATION_SIZE)) return false;
  const completed = run.answers.length === ORIENTATION_SIZE;
  if (completed ? !isTime(run.finishedAt) || run.finishedAt! < run.startedAt : run.finishedAt !== undefined) return false;
  if (!run.questions.every((id) => state.used.includes(id) === completed)) return false;
  return orientationBlocks.every(({ id }) => {
    const first = run.questions.slice(0, initialLength).map((question) => byId.get(question)!)
      .filter(({ block }) => block === id);
    const later = run.questions.slice(initialLength).map((question) => byId.get(question)!)
      .filter(({ block }) => block === id);
    return first.length === 2 && first.every(({ core }) => core) && first[0].kind !== first[1].kind &&
      (run.questions.length === initialLength || (later.length === 3 && later.every(({ core }) => !core) &&
        later.filter(({ kind }) => kind === "entry").length === 1));
  });
}
