import { appendAttempt } from "./activity.ts";
import { creditPlacement, lessonProbes, questionsFor } from "./assessmentModel.ts";
import type { Lesson } from "./course.ts";
import { makeQuestion, optionId } from "./examAttempt.ts";
import type { Profile } from "./model.ts";
import { schedule } from "./review.ts";

type Topic = { id: string; alternate: boolean; signature: string; order: string[][] };
export type PlacementSession = {
  version: 1;
  id: string;
  topics: Topic[];
  answers: (string | null)[];
};

const questionsPerTopic = 2;
const token = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 100;

export function validPlacement(value: unknown, catalog: Lesson[]): value is PlacementSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<PlacementSession>;
  if (session.version !== 1 || !token(session.id) ||
      !Array.isArray(session.topics) || !session.topics.length || session.topics.length > catalog.length ||
      !Array.isArray(session.answers) || session.answers.length > session.topics.length * questionsPerTopic) return false;
  if (!session.topics.every((topic) =>
    topic && catalog.some((lesson) => lesson.id === topic.id) && typeof topic.alternate === "boolean" && token(topic.signature) &&
    Array.isArray(topic.order) && topic.order.length === questionsPerTopic &&
    topic.order.every((ids) => Array.isArray(ids) && ids.length >= 2 && ids.length <= 8 &&
      new Set(ids).size === ids.length && ids.every(token)))) return false;
  return new Set(session.topics.map((topic) => topic.id)).size === session.topics.length &&
    session.answers.every((answer, position) => answer === null ||
      session.topics![Math.floor(position / questionsPerTopic)].order[position % questionsPerTopic].includes(answer));
}

function placementQuestions(lesson: Lesson, alternate: boolean, legacy = false) {
  const probes = legacy ? lessonProbes(lesson) : questionsFor(lesson, alternate);
  return probes.map((question, index) =>
    makeQuestion(lesson.id + ":placement:" + index, question.prompt, question.choices, question.key, question.why));
}

function questionSignature(questions: ReturnType<typeof placementQuestions>) {
  return optionId(JSON.stringify(questions.map(({ prompt, options, correct }) => ({ prompt, options, correct }))));
}

export function startPlacement(p: Profile, catalog: Lesson[], ids: string[], id: string): Profile {
  if (!p.name || p.placementSession) return p;
  const byId = new Map(catalog.map((lesson) => [lesson.id, lesson]));
  const topics = [...new Set(ids)].map((id) => byId.get(id))
    .filter((lesson): lesson is Lesson => !!lesson && !p.completed.includes(lesson.id))
    .map((lesson) => {
      const alternate = !!((p.activity || []).filter(
        (attempt) => attempt.kind === "placement" && attempt.subject === lesson.title,
      ).length % 2);
      const questions = placementQuestions(lesson, alternate);
      const order = questions.map((question) => {
        const ids = question.options.map((option) => option.id);
        for (let index = ids.length - 1; index > 0; index--) {
          const other = Math.floor(Math.random() * (index + 1));
          [ids[index], ids[other]] = [ids[other], ids[index]];
        }
        return ids;
      });
      return { id: lesson.id, alternate, signature: questionSignature(questions), order };
    });
  return topics.length ? { ...p, placementSession: { version: 1, id, topics, answers: [] } } : p;
}

function compatibleQuestions(
  topic: Topic, questions: ReturnType<typeof placementQuestions>,
) {
  return questions.length === questionsPerTopic && topic.signature === questionSignature(questions) &&
    questions.every((question, index) =>
      question.options.length === topic.order[index].length &&
      topic.order[index].every((id) => question.options.some((option) => option.id === id)));
}

export function savedPlacementQuestions(lesson: Lesson, topic: Topic) {
  const questions = placementQuestions(lesson, topic.alternate);
  if (compatibleQuestions(topic, questions)) return { questions, legacy: false };
  const legacy = placementQuestions(lesson, topic.alternate, true);
  return compatibleQuestions(topic, legacy) ? { questions: legacy, legacy: true } : undefined;
}

export function placementCursor(session: PlacementSession, catalog: Lesson[]) {
  const position = session.answers.length;
  const topicIndex = Math.floor(position / questionsPerTopic);
  const questionIndex = position % questionsPerTopic;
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

export function submitPlacement(
  p: Profile, catalog: Lesson[], id: string, position: number, answer: string | null, now: number,
): Profile {
  const session = p.placementSession;
  if (!session || session.id !== id || session.answers.length !== position) return p;
  const cursor = placementCursor(session, catalog);
  if (cursor.status !== "question" || (answer !== null && !cursor.order.includes(answer))) return p;
  const answers = [...session.answers, answer];
  const updated = { ...p, placementSession: { ...session, answers } };
  if (cursor.questionIndex + 1 < questionsPerTopic) return updated;
  const topicAnswers = answers.slice(-questionsPerTopic);
  const errors = cursor.questions.filter((question, index) => question.correct !== topicAnswers[index]).length;
  const indices = cursor.questions.map((question, index) =>
    question.options.findIndex((option) => option.id === topicAnswers[index]));
  const next = creditPlacement(updated, cursor.lesson.id, indices, catalog, cursor.topic.alternate, cursor.legacy);
  return appendAttempt(schedule(next, now), "placement", cursor.lesson.title, errors === 0, errors);
}
