export type LessonStudy = readonly [
  fundamentals: string,
  mechanics: string,
  diagram: readonly [string, string, string],
  example: string,
  walkthrough: string,
  takeaway: string,
];

export type StudySet = Record<string, LessonStudy>;
