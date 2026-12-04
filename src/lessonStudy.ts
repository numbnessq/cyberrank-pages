import { attackStudy } from "./attackStudy.ts";
import { careerStudy } from "./careerStudy.ts";
import { coreStudy } from "./coreStudy.ts";
import { networkStudy } from "./networkStudy.ts";
import { operationsStudy } from "./operationsStudy.ts";
import { owaspStudy } from "./owaspStudy.ts";
import type { LessonStudy } from "./studyTypes.ts";
import { electiveStudy } from "./electives.ts";

const studyById: Readonly<Partial<Record<string, LessonStudy>>> = {
  ...networkStudy,
  ...coreStudy,
  ...operationsStudy,
  ...owaspStudy,
  ...careerStudy,
  ...attackStudy,
};

export const lessonStudy = Object.freeze(studyById);

export function findLessonStudy(id: string): LessonStudy | undefined {
  return Object.hasOwn(studyById, id) ? studyById[id] : Object.hasOwn(electiveStudy, id) ? electiveStudy[id] : undefined;
}
