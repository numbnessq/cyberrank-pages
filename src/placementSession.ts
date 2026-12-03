import { appendAttempt } from "./activity.ts";
import { diagnosticAdditions } from "./assessmentAdditions.ts";
import { diagnosticScenarios } from "./diagnosticScenarios.ts";
import { scenarioBanks } from "./scenarioBanks.ts";
import { scenarioProbes } from "./scenarioAssessment.ts";
import { markPlacement, lessonProbes, questionsFor } from "./assessmentModel.ts";
import type { Lesson } from "./course.ts";
import { makeQuestion, optionId } from "./examAttempt.ts";
import { legacyQuizOptions } from "./legacyQuizOptions.ts";
import type { Profile } from "./model.ts";
import { schedule } from "./review.ts";
import { routeProbe } from "./routeQuestions.ts";

type Topic = { id: string; alternate?: boolean; keys?: string[]; signature: string; order: string[][] };
export type PlacementSession = {
  version: 1 | 2;
  id: string;
  topics: Topic[];
  answers: (string | null)[];
};

export type PlacementAttempts = Record<string, { used: string[]; retryAt: number }>;
export const PLACEMENT_RETRY_MS = 10 * 60 * 1000;
const token = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 100;

export function validPlacementAttempts(value: unknown, catalog: Lesson[]): value is PlacementAttempts {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.entries(value).every(([id, entry]) =>
    catalog.some((lesson) => lesson.id === id) && entry && typeof entry === "object" &&
    Number.isSafeInteger(entry.retryAt) && entry.retryAt >= 0 &&
    Array.isArray(entry.used) && new Set(entry.used).size === entry.used.length && entry.used.every(token));
}

export function validPlacement(value: unknown, catalog: Lesson[]): value is PlacementSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<PlacementSession>;
  if ((session.version !== 1 && session.version !== 2) || !token(session.id) ||
      !Array.isArray(session.topics) || !session.topics.length || session.topics.length > catalog.length ||
      !Array.isArray(session.answers)) return false;
  if (!session.topics.every((topic) =>
    topic && catalog.some((lesson) => lesson.id === topic.id) && token(topic.signature) && Array.isArray(topic.order) &&
    (session.version === 1 ? typeof topic.alternate === "boolean" && topic.keys === undefined && topic.order.length === 2
      : Array.isArray(topic.keys) && topic.keys.length === topic.order.length &&
        topic.keys.length >= 2 && topic.keys.length <= 3 && new Set(topic.keys).size === topic.keys.length && topic.keys.every(token)) &&
    topic.order.every((ids) => Array.isArray(ids) && ids.length >= 2 && ids.length <= 8 &&
      new Set(ids).size === ids.length && ids.every(token)))) return false;
  const slots = session.topics.flatMap(({ order }) => order);
  return new Set(session.topics.map((topic) => topic.id)).size === session.topics.length &&
    session.answers.length <= slots.length &&
    session.answers.every((answer, position) => answer === null || slots[position].includes(answer));
}

function placementQuestions(lesson: Lesson, alternate: boolean, legacy = false) {
  const old = legacyQuizOptions[lesson.id];
  const probes = legacy ? lessonProbes({
    ...lesson, answers: old?.answers ?? lesson.answers, choices: old?.choices ?? lesson.choices,
  }) : questionsFor(lesson, alternate);
  return probes.map((question, index) =>
    makeQuestion(lesson.id + ":placement:" + index, question.prompt, question.choices, question.key, question.why));
}

function questionSignature(questions: ReturnType<typeof placementQuestions>) {
  return optionId(JSON.stringify(questions.map(({ prompt, options, correct }) => ({ prompt, options, correct }))));
}

const questionKey = (prompt: string) => optionId(prompt.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim());

export function placementBank(lesson: Lesson) {
  const scenario = diagnosticScenarios[lesson.id];
  const addons = [...(diagnosticAdditions[lesson.id] ?? []), ...(scenario ? [scenario] : [])];
  const supplemental = scenarioBanks[lesson.id]?.[0];
  const questions = [...placementQuestions(lesson, false), ...placementQuestions(lesson, true),
    ...addons.map((item, index) => {
      const { prompt, choices, key, why } = routeProbe(item, index);
      return makeQuestion(lesson.id + ":placement:new:" + index, prompt, choices, key, why);
    }),
    ...(supplemental ? scenarioProbes(supplemental).map(({ prompt, choices, key, why }, index) =>
      makeQuestion(lesson.id + ":placement:scenario:" + index, prompt, choices, key, why)) : [])];
  return [...new Map(questions.map((question) => [questionKey(question.prompt), question])).values()];
}

export function placementQuestionCount(lesson: Lesson) {
  return Math.min(3, placementBank(lesson).length);
}

function unusedPlacement(p: Profile, lesson: Lesson) {
  const used = p.placementAttempts?.[lesson.id]?.used ?? [];
  const bank = placementBank(lesson);
  const count = Math.min(3, bank.length);
  const questions = bank.filter(({ prompt }) => !used.includes(questionKey(prompt))).slice(0, count);
  return count >= 2 && questions.length === count ? questions : undefined;
}

export function placementAccess(p: Profile, lesson: Lesson, now: number) {
  const retryAt = p.placementAttempts?.[lesson.id]?.retryAt ?? 0;
  if (retryAt > now) return { status: "waiting", retryAt } as const;
  return { status: unusedPlacement(p, lesson) ? "ready" : "exhausted" } as const;
}

function reservePlacement(p: Profile, catalog: Lesson[], now: number): Profile {
  if (!p.placementSession) return p;
  const cursor = placementCursor(p.placementSession, catalog);
  if (cursor.status !== "question") return p;
  const id = cursor.lesson.id;
  const used = [...new Set([...(p.placementAttempts?.[id]?.used ?? []),
    ...cursor.questions.map(({ prompt }) => questionKey(prompt))])];
  return { ...p, placementAttempts: { ...p.placementAttempts, [id]: { used, retryAt: now + PLACEMENT_RETRY_MS } } };
}

export function startPlacement(p: Profile, catalog: Lesson[], ids: string[], id: string, now = Date.now()): Profile {
  if (!p.name || p.placementSession) return p;
  const byId = new Map(catalog.map((lesson) => [lesson.id, lesson]));
  const topics = [...new Set(ids)].map((id) => byId.get(id))
    .filter((lesson): lesson is Lesson => !!lesson && !p.completed.includes(lesson.id))
    .flatMap((lesson) => {
      if ((p.placementAttempts?.[lesson.id]?.retryAt ?? 0) > now) return [];
      const questions = unusedPlacement(p, lesson);
      if (!questions) return [];
      const order = questions.map((question) => {
        const ids = question.options.map((option) => option.id);
        for (let index = ids.length - 1; index > 0; index--) {
          const other = Math.floor(Math.random() * (index + 1));
          [ids[index], ids[other]] = [ids[other], ids[index]];
        }
        return ids;
      });
      return [{ id: lesson.id, keys: questions.map(({ prompt }) => questionKey(prompt)), signature: questionSignature(questions), order }];
    });
  if (!topics.length) return p;
  return reservePlacement({ ...p, placementSession: { version: 2, id, topics, answers: [] } }, catalog, now);
}

function compatibleQuestions(
  topic: Topic, questions: ReturnType<typeof placementQuestions>,
) {
  return questions.length === topic.order.length && topic.signature === questionSignature(questions) &&
    questions.every((question, index) =>
      question.options.length === topic.order[index].length &&
      topic.order[index].every((id) => question.options.some((option) => option.id === id)));
}

export function savedPlacementQuestions(lesson: Lesson, topic: Topic) {
  if (topic.keys) {
    const bank = new Map(placementBank(lesson).map((question) => [questionKey(question.prompt), question]));
    const questions = topic.keys.flatMap((key) => bank.get(key) ?? []);
    return compatibleQuestions(topic, questions) ? { questions, legacy: false } : undefined;
  }
  const questions = placementQuestions(lesson, topic.alternate ?? false);
  if (compatibleQuestions(topic, questions)) return { questions, legacy: false };
  const legacy = placementQuestions(lesson, topic.alternate ?? false, true);
  return compatibleQuestions(topic, legacy) ? { questions: legacy, legacy: true } : undefined;
}

export function placementCursor(session: PlacementSession, catalog: Lesson[]) {
  let questionIndex = session.answers.length;
  const topicIndex = session.topics.findIndex((topic) => {
    if (questionIndex < topic.order.length) return true;
    questionIndex -= topic.order.length;
    return false;
  });
  const topic = session.topics[topicIndex];
  if (!topic) return { status: "done" } as const;
  const lesson = catalog.find((item) => item.id === topic.id);
  const saved = lesson && savedPlacementQuestions(lesson, topic);
  if (!lesson || !saved) return { status: "changed" } as const;
  return {
    status: "question", topic, lesson, topicIndex, questionIndex, ...saved,
    question: saved.questions[questionIndex], order: topic.order[questionIndex],
  } as const;
}

export function finishedPlacementTopics(session: PlacementSession) {
  let remaining = session.answers.length;
  return session.topics.filter(({ order }) => (remaining -= order.length) >= 0);
}

export function submitPlacement(
  p: Profile, catalog: Lesson[], id: string, position: number, answer: string | null, now: number,
): Profile {
  const session = p.placementSession;
  if (!session || session.id !== id || session.answers.length !== position) return p;
  const cursor = placementCursor(session, catalog);
  if (cursor.status !== "question" || (answer !== null && !cursor.order.includes(answer))) return p;
  const answers = [...session.answers, answer];
  const reserved = cursor.questionIndex === 0 ? reservePlacement(p, catalog, now) : p;
  const updated = { ...reserved, placementSession: { ...session, answers } };
  if (cursor.questionIndex + 1 < cursor.questions.length) return updated;
  const topicAnswers = answers.slice(-cursor.questions.length);
  const errors = cursor.questions.filter((question, index) => question.correct !== topicAnswers[index]).length;
  const topicId = cursor.lesson.id;
  const used = [...new Set([...(updated.placementAttempts?.[topicId]?.used ?? []),
    ...cursor.questions.map(({ prompt }) => questionKey(prompt))])];
  const recorded = { ...updated, placementAttempts: {
    ...updated.placementAttempts, [topicId]: { used, retryAt: errors ? now + PLACEMENT_RETRY_MS : 0 },
  } };
  const next = errors ? recorded : markPlacement(recorded, topicId);
  return reservePlacement(appendAttempt(schedule(next, now), "placement", cursor.lesson.title, errors === 0, errors, now), catalog, now);
}
