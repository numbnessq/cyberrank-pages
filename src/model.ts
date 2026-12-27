import { validReading } from "./studio/reading/library.ts";
import { validWorkshop, type WorkshopLog } from "./workshop/results.ts";
import { validAlbum, type Album } from "./contracts/album.ts";
import { validRuns, type IntroRuns } from "./studio/challenge.ts";
import { validRoomProgress, type RoomProgress } from "./studio/labs/track.ts";
import { validStudy, type Study } from "./studio/progress.ts";
import { policyLabs } from "./policyLabs.ts";
import { careerCases } from "./careers.ts";
import { validActivity, type Attempt } from "./activity.ts";
import { specialties, qualified } from "./specialties.ts";
import { validReviews, type Review } from "./review.ts";
import { cases } from "./casework.ts";
import { linuxLabs } from "./linuxLab.ts";
import { inputLabs } from "./inputLabs.ts";
import { reviewLabs } from "./reviewLabs.ts";
import { appLessons } from "./course.ts";
import { examPool, examResult, validExamAttempt, type ExamAttempt } from "./examAttempt.ts";
import { validPlacement, validPlacementAttempts, type PlacementAttempts, type PlacementSession } from "./placementSession.ts";
import { validCtf, type CtfRuns } from "./ctf.ts";
import { validEngagement, type Engagement } from "./engagement.ts";
import { validOrientation, type Orientation } from "./orientation.ts";
import { validPracticeJournal, type PracticeJournal } from "./practiceJournal.ts";
import { validQuickRoute, type QuickRoute } from "./quickRoute.ts";
import { validCampaign, type Campaign } from "./contracts/engine.ts";
import { validDecor, type Decor } from "./contracts/rewards.ts";
import { validBroadcast, type Broadcast } from "./firstShift/story.ts";
import { migrateStories, validStories, type Stories } from "./secondFrequency/story.ts";
export type Profile = {
  study?: Study;
  roomPractice?: RoomProgress;
  reading?: string[];
  introRuns?: IntroRuns;
  workshop?: WorkshopLog;
  stories?: Stories;
  broadcast?: Broadcast;
  decor?: Decor;
  campaign?: Campaign;
  album?: Album;
  version: 1;
  name: string;
  completed: string[];
  specialization?: string;
  placement?: string[];
  placementSession?: PlacementSession;
  placementAttempts?: PlacementAttempts;
  examConfirmed?: string[];
  labBadges?: string[];
  reviews?: Record<string, Review>;
  activity?: Attempt[];
  exams?: Record<string, ExamAttempt>;
  ctf?: CtfRuns;
  engagement?: Engagement;
  orientation?: Orientation;
  practiceJournal?: PracticeJournal;
  quickRoute?: QuickRoute;
};
export const fresh = (): Profile => ({ version: 1, name: "", completed: [] });
export const available = (requires: string | undefined, p: Profile) =>
  !requires || p.completed.includes(requires);
export function complete(p: Profile, id: string, catalog = appLessons): Profile {
  const lesson = catalog.find((l) => l.id === id);
  if (
    !p.name ||
    !lesson ||
    !available(lesson.requires, p) ||
    p.completed.includes(id)
  )
    return p;
  return { ...p, completed: [...p.completed, id] };
}
export function decode(raw: string, catalog = appLessons): Profile {
  const p = JSON.parse(raw);
  if (
    !p ||
    p.version !== 1 ||
    typeof p.name !== "string" ||
    p.name.length > 24 ||
    !Array.isArray(p.completed)
  )
    throw Error("Формат профиля не поддерживается.");
  let checked: Profile = { ...fresh(), name: p.name.trim() };
  if (p.workshop !== undefined) {
    if (!validWorkshop(p.workshop)) throw Error("Некорректный журнал мастерской.");
    checked.workshop = p.workshop;
  }
  if (p.introRuns !== undefined) {
    if (!validRuns(p.introRuns)) throw Error("Некорректные попытки вводных уроков.");
    checked.introRuns = p.introRuns;
  }
  if (p.reading !== undefined) {
    if (!validReading(p.reading)) throw Error("Некорректный список прочитанных тем.");
    checked.reading = p.reading;
  }
  if (p.roomPractice !== undefined) {
    if (!validRoomProgress(p.roomPractice)) throw Error("Некорректный прогресс практических комнат.");
    checked.roomPractice = p.roomPractice;
  }
  if (p.study !== undefined) {
    if (!validStudy(p.study)) throw Error("Некорректный прогресс курса.");
    checked.study=p.study;
  }
  if (p.stories !== undefined) {
    if (!validStories(p.stories)) throw Error("Некорректное сохранение «Второй частоты».");
    checked.stories = migrateStories(p.stories);
  }
  if (p.broadcast !== undefined) {
    if (!validBroadcast(p.broadcast)) throw Error("Некорректный эфирный лист.");
    checked.broadcast=p.broadcast;
  }
  if (p.album !== undefined) {
    if (!validAlbum(p.album)) throw Error("Некорректный журнал альбома.");
    checked.album = p.album;
  }
  if (p.campaign !== undefined) {
    if (!validCampaign(p.campaign)) throw Error("Некорректный архив контрактов.");
    checked.campaign = p.campaign;
  }
  if (p.decor !== undefined) {
    if (!validDecor(p.decor,checked.campaign ?? {})) throw Error("Некорректное оформление терминала.");
    checked.decor = p.decor;
  }
  const placements: unknown = p.placement;
  if (
    placements !== undefined &&
    (!Array.isArray(placements) ||
      new Set(placements).size !== placements.length ||
      placements.some(
        (id) => !catalog.some((l) => l.id === id) || !p.completed.includes(id),
      ))
  )
    throw Error("Некорректные результаты диагностики.");
  for (const id of p.completed) {
    if (Array.isArray(placements) && placements.includes(id)) {
      if (!checked.name || checked.completed.includes(id))
        throw Error("Некорректный зачёт.");
      checked = {
        ...checked,
        completed: [...checked.completed, id],
        placement: [...(checked.placement || []), id],
      };
      continue;
    }
    const next = complete(checked, id, catalog);
    if (next === checked) throw Error("Нарушена последовательность навыков.");
    checked = next;
  }
  if (p.labBadges !== undefined) {
    if (
      !Array.isArray(p.labBadges) ||
      new Set(p.labBadges).size !== p.labBadges.length ||
      p.labBadges.some(
        (id: unknown) =>
          ![...linuxLabs, ...inputLabs, ...reviewLabs, ...cases, ...careerCases, ...policyLabs].some((c) => c.id === id),
      ) ||
      (!checked.name && p.labBadges.length)
    )
      throw Error("Некорректный результат практикума.");
    checked = { ...checked, labBadges: [...p.labBadges] };
  }
  if (p.reviews !== undefined) {
    if (!validReviews(p.reviews, checked))
      throw Error("Некорректное расписание испытаний.");
    checked = { ...checked, reviews: p.reviews };
  }
  if (p.specialization !== undefined) {
    const spec = specialties.find((s) => s.id === p.specialization);
    if (!spec || !qualified(checked, spec))
      throw Error("Условия специализации не выполнены.");
    checked.specialization = spec.id;
  }
  if (p.activity !== undefined) {
    if (!validActivity(p.activity)) throw Error("Некорректный журнал попыток.");
    checked.activity = p.activity;
  }
  if (p.exams !== undefined) {
    if (!p.exams || typeof p.exams !== "object" || Array.isArray(p.exams) ||
      Object.entries(p.exams).some(([id, attempt]) =>
        !catalog.some((lesson) => lesson.id === id) || !validExamAttempt(attempt)) ||
      (!checked.name && Object.keys(p.exams).length)) {
      throw Error("Некорректные данные экзамена.");
    }
    checked.exams = p.exams;
  }
  if (p.placementSession !== undefined) {
    if (!checked.name || !validPlacement(p.placementSession, catalog))
      throw Error("Некорректная попытка диагностики.");
    checked.placementSession = p.placementSession;
  }
  if (p.placementAttempts !== undefined) {
    if (!checked.name || !validPlacementAttempts(p.placementAttempts, catalog))
      throw Error("Некорректная история диагностики.");
    checked.placementAttempts = p.placementAttempts;
  }
  if (p.examConfirmed !== undefined) {
    if (!Array.isArray(p.examConfirmed) || new Set(p.examConfirmed).size !== p.examConfirmed.length ||
      p.examConfirmed.some((id: unknown) => typeof id !== "string" || !checked.placement?.includes(id)))
      throw Error("Некорректные подтверждения экзаменом.");
    checked.examConfirmed = p.examConfirmed;
  }
  for (const id of checked.placement ?? []) {
    if (checked.examConfirmed?.includes(id)) continue;
    const attempt = checked.exams?.[id];
    const lesson = catalog.find((item) => item.id === id);
    if (attempt && lesson && examResult(attempt, examPool(lesson, attempt))?.errors === 0)
      checked = confirmExam(checked, id);
  }
  if (p.ctf !== undefined) {
    if (!checked.name || !validCtf(p.ctf)) throw Error("Некорректные данные CTF.");
    checked.ctf = p.ctf;
  }
  if (p.engagement !== undefined) {
    if (!checked.name || !validEngagement(p.engagement)) throw Error("Некорректный прогресс мини-заданий.");
    checked.engagement = p.engagement;
  }
  if (p.orientation !== undefined) {
    if (!validOrientation(p.orientation)) throw Error("Некорректная попытка входного теста.");
    checked.orientation = p.orientation;
  }
  if (p.practiceJournal !== undefined) {
    if (!validPracticeJournal(p.practiceJournal)) throw Error("Некорректный журнал практики.");
    checked.practiceJournal = p.practiceJournal;
  }
  if (p.quickRoute !== undefined) {
    if (!validQuickRoute(p.quickRoute)) throw Error("Некорректная попытка короткого теста.");
    checked.quickRoute = p.quickRoute;
  }
  return checked;
}

export function confirmExam(p: Profile, id: string): Profile {
  if (!p.placement?.includes(id) || p.examConfirmed?.includes(id)) return p;
  return { ...p, examConfirmed: [...(p.examConfirmed ?? []), id] };
}
export { ratings } from "./scoring.ts";
