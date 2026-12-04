import type { Lesson } from "./course.ts";
import { examAdditions } from "./assessmentAdditions.ts";
import { scenarioBanks } from "./scenarioBanks.ts";
import { scenarioProbes } from "./scenarioAssessment.ts";
import { legacyQuizOptions } from "./legacyQuizOptions.ts";
import { questionBank, routeProbe } from "./routeQuestions.ts";
import { practicalExamData } from "./practicalExamData.ts";
import { readableChoices } from "./distractors.ts";

export type ExamQuestion = {
  id: string;
  prompt: string;
  options: { id: string; text: string }[];
  originalOptions?: { id: string; text: string }[];
  correct: string;
  explanation: string;
  input?: { label: string; format: string; evidence: string; expected: string; caseSensitive?: boolean };
  historical?: boolean;
};

type LegacyExam = {
  version: 1;
  id: string;
  question: string;
  order: string[];
  used: string[];
  answer: string | null;
  retryAt: number;
};
type ExamRound = { question: string; signature: string; order: string[]; answer: string | null };
export type ExamRun = { version: 2; id: string; rounds: ExamRound[]; used: string[]; retryAt: number };
export type ExamAttempt = LegacyExam | ExamRun;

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
  const options = choices.map((text) => ({ id: optionId(text), text }));
  const edited = readableChoices(choices, key);
  return {
    id,
    prompt,
    options: options.map((option, index) => ({ ...option, text: edited[index] })),
    ...(options.some(({ text }, index) => text !== edited[index]) ? { originalOptions: options } : {}),
    correct: optionId(choices[key]),
    explanation,
  };
}

export function examPool(lesson: Lesson, attempt?: ExamAttempt, revealed: readonly string[] = []): ExamQuestion[] {
  const primary = makeQuestion(
    lesson.id + ":exam:1",
    lesson.exam,
    lesson.choices,
    lesson.key,
    lesson.intro,
  );
  const extra = questionBank[lesson.id]?.exam;
  const practice = makeQuestion(lesson.id + ":practice", lesson.exercise, lesson.answers, lesson.correct, lesson.feedback);
  const legacy = legacyQuizOptions[lesson.id];
  const variants = extra?.map((item, index) => {
    const probe = routeProbe(item, index);
    return makeQuestion(lesson.id + ":exam:" + (index + 2), probe.prompt, probe.choices, probe.key, probe.why);
  }) ?? [practice];
  for (const [index, item] of (examAdditions[lesson.id] ?? []).entries()) {
    const probe = routeProbe(item, index);
    variants.push(makeQuestion(lesson.id + ":exam:extra:" + (index + 1), probe.prompt, probe.choices, probe.key, probe.why));
  }
  const supplemental = scenarioBanks[lesson.id]?.[1];
  if (supplemental) {
    for (const [index, { prompt, choices, key, why }] of scenarioProbes(supplemental).entries()) {
      variants.push(makeQuestion(lesson.id + ":exam:scenario:" + index, prompt, choices, key, why));
    }
  }
  if (extra && attempt?.version === 2 && attempt.rounds.some(({ question }) => question === practice.id)) {
    const savedPractice = legacy?.answers
      ? makeQuestion(practice.id, lesson.exercise, legacy.answers, lesson.correct, lesson.feedback) : practice;
    variants.push({ ...savedPractice, historical: true });
  }
  if (legacy?.choices && attempt?.version === 2 && attempt.rounds.some(({ question }) => question === primary.id)) {
    const previous = makeQuestion(primary.id, lesson.exam, legacy.choices, lesson.key, lesson.intro);
    variants.push({ ...previous, historical: true });
  }
  const examples = lesson.id === "dns" ? [
    ["NXDOMAIN", "FLAGS: 0x8183\nQUESTION: archive.training.test. IN A\nANSWER COUNT: 0\nAUTHORITY: training.test. SOA …", "Младшая тетрада 3 даёт NXDOMAIN: запрошенное имя не существует."],
    ["SERVFAIL", "FLAGS: 0x8182\nQUESTION: reports.training.test. IN AAAA\nANSWER COUNT: 0", "Младшая тетрада 2 даёт SERVFAIL. Резолвер не смог обработать запрос, существование имени не установлено."],
    ["NOERROR", "FLAGS: 0x8180\nQUESTION: v6only.training.test. IN A\nANSWER COUNT: 0\nAUTHORITY: training.test. SOA …", "Младшая тетрада 0 даёт NOERROR. В этом ответе запрошенной записи A нет."],
  ] : lesson.id === "cidr" ? [
    ["203.0.113.64/27", "Хост: 203.0.113.73/27", "Префикс /27 даёт шаг 32. Октет 73 находится в диапазоне 64–95."],
    ["198.51.100.160/28", "Хост: 198.51.100.174/28", "Префикс /28 даёт шаг 16. Октет 174 находится в диапазоне 160–175."],
    ["192.0.2.128/25", "Хост: 192.0.2.199/25", "Префикс /25 делит октет пополам. Октет 199 находится в диапазоне 128–255."],
  ] : lesson.id === "http" ? [
    ["R28", "front 202 R28 /jobs/request\nfront 200 R31 /jobs/result\nworker R28 state=ready\nworker R31 state=queued", "Только R28 связан с исходным запросом и подтверждением готовности от обработчика."],
    ["R45", "front 200 R46 /jobs/result\nfront 202 R45 /jobs/request\nworker R46 state=cancelled\nworker R45 state=ready", "Журнал обработчика подтверждает готовность R45. Фронтовой статус сам по себе не связывает разные ID."],
    ["R70", "front 202 R72 /jobs/request\nfront 202 R70 /jobs/request\nworker R72 state=queued\nworker R70 state=ready", "Оба запроса приняты. Готовность подтверждена только для R70."],
  ] : [];
  const example = practicalExamData[lesson.id];
  const prompt = example?.prompt ?? (lesson.id === "dns" ? "Восстановите текстовый код ответа из поля FLAGS."
    : lesson.id === "cidr" ? "Вычислите адрес сети и запишите его с длиной префикса."
    : "Какой идентификатор связывает принятый запрос с подтверждённой готовностью результата?");
  const label = example?.label ?? (lesson.id === "dns" ? "Код ответа DNS" : lesson.id === "cidr" ? "Адрес сети с префиксом" : "Идентификатор запроса");
  const format = example?.format ?? (lesson.id === "dns" ? "Введите название латиницей."
    : lesson.id === "cidr" ? "Формат ответа — адрес/префикс." : "Введите только идентификатор.");
  const pool = [primary, ...variants, ...(example?.cases ?? examples).map(([expected, evidence, explanation], index) => ({
    id: lesson.id + ":input:" + (index + 1),
    prompt,
    options: [], correct: optionId(expected), explanation,
    input: { label, format, evidence, expected, caseSensitive: lesson.id === "linux" },
  }))];
  return pool.map((question) => revealed.includes(question.id) ? { ...question, historical: true } : question);
}

export function validExamAttempt(value: unknown): value is ExamAttempt {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Partial<Omit<ExamRun & Omit<LegacyExam, "version">, "version">> & { version?: number };
  const tokens = (values: unknown, limit: number): values is string[] =>
    Array.isArray(values) && values.length <= limit &&
    new Set(values).size === values.length &&
    values.every((token) => typeof token === "string" && token.length > 0 && token.length <= 100);
  const token = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 100;
  if (!token(entry.id) || !tokens(entry.used, 100) || !entry.used.length ||
    typeof entry.retryAt !== "number" || !Number.isSafeInteger(entry.retryAt) ||
    entry.retryAt < 0 || entry.retryAt > 8.64e15) return false;
  if (entry.version === 1) return token(entry.question) && entry.used.includes(entry.question) &&
    tokens(entry.order, 8) && entry.order.length >= 2 &&
    (entry.answer === null || (token(entry.answer) && entry.order.includes(entry.answer)));
  if (entry.version !== 2 || !Array.isArray(entry.rounds) || entry.rounds.length !== 2) return false;
  const used = entry.used;
  return entry.rounds.every((round) => round && token(round.question) && used.includes(round.question) &&
    token(round.signature) && tokens(round.order, 8) && round.order.length !== 1 &&
    (round.answer === null || (token(round.answer) &&
      (round.order.length ? round.order.includes(round.answer) : /^option-[a-z0-9]+$/.test(round.answer))))) &&
    new Set(entry.rounds.map((round) => round.question)).size === entry.rounds.length &&
    !(entry.rounds[0].answer === null && entry.rounds[1].answer !== null) &&
    (entry.retryAt === 0 || entry.rounds.every((round) => round.answer !== null));
}

const signature = (question: ExamQuestion) =>
  optionId(JSON.stringify([question.prompt, question.originalOptions ?? question.options, question.correct, question.input?.evidence]));

export function examRounds(attempt: ExamAttempt | undefined, pool: ExamQuestion[]) {
  if (attempt?.version !== 2) return [];
  const state = attempt.rounds.map((round) => ({
    round,
    question: pool.find((question) => question.id === round.question && signature(question) === round.signature &&
      question.options.length === round.order.length &&
      round.order.every((id) => question.options.some((option) => option.id === id))),
  }));
  return state.flatMap(({ round, question }) => question ? [{ round, question }] : []);
}

export function examResult(attempt: ExamAttempt | undefined, pool: ExamQuestion[]) {
  const rounds = examRounds(attempt, pool);
  if (rounds.length !== 2 || rounds.some(({ round }) => round.answer === null)) return undefined;
  return { errors: rounds.filter(({ round, question }) => round.answer !== question.correct).length };
}

function shuffle<T>(values: T[], random: () => number) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function unusedExamQuestions(previous: ExamAttempt | undefined, pool: ExamQuestion[]) {
  const eligible = pool.filter((question) => !question.historical);
  const unused = eligible.filter((question) => !previous?.used.includes(question.id));
  const choices = unused.filter((question) => !question.input);
  const input = unused.filter((question) => question.input);
  return eligible.some((question) => question.input)
    ? { choices, input, ready: choices.length > 0 && input.length > 0 }
    : { choices, input, ready: choices.length >= 2 };
}

export function examBankExhausted(previous: ExamAttempt | undefined, pool: ExamQuestion[]) {
  return !unusedExamQuestions(previous, pool).ready;
}

export function startExam(
  previous: ExamAttempt | undefined,
  pool: ExamQuestion[],
  now: number,
  id: string,
  random = Math.random,
): ExamRun | undefined {
  if (pool.length < 2) return undefined;
  const rounds = examRounds(previous, pool);
  const result = examResult(previous, pool);
  if (previous?.version === 2 && rounds.length === 2 &&
      (!result || result.errors === 0 || previous.retryAt > now)) {
    return previous;
  }
  const { choices, input, ready } = unusedExamQuestions(previous, pool);
  if (!ready) return previous?.version === 2 ? previous : undefined;
  const used = previous?.used ?? [];
  const selected = input.length
    ? [shuffle(choices, random)[0], shuffle(input, random)[0]]
    : shuffle(choices, random).slice(0, 2);
  return {
    version: 2, id,
    rounds: selected.map((question) => ({ question: question.id, signature: signature(question),
      order: shuffle(question.options.map((option) => option.id), random), answer: null })),
    used: [...new Set([...used, ...selected.map((question) => question.id)])], retryAt: 0,
  };
}

export function submitExam(
  attempt: ExamAttempt | undefined,
  pool: ExamQuestion[],
  id: string,
  questionId: string,
  answer: string,
  now: number,
): ExamAttempt | undefined {
  if (attempt?.version !== 2 || attempt.id !== id) return attempt;
  const rounds = examRounds(attempt, pool);
  const current = rounds.find(({ round }) => round.answer === null);
  if (rounds.length !== 2 || !current || current.question.id !== questionId) return attempt;
  const normalized = current.question.input?.caseSensitive ? answer.trim() : answer.trim().toUpperCase();
  if (current.question.input ? !/^[A-Za-z0-9./ ]{1,60}$/.test(normalized) : !current.round.order.includes(answer))
    return attempt;
  const updated = { ...attempt, rounds: attempt.rounds.map((round) => round === current.round
    ? { ...round, answer: current.question.input ? optionId(normalized) : answer } : round) };
  const exhausted = pool.every((candidate) => candidate.historical || attempt.used.includes(candidate.id));
  return exhausted && examResult(updated, pool)?.errors ? { ...updated, retryAt: now + EXAM_RETRY_MS } : updated;
}
