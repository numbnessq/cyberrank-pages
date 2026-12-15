import { ratings } from "./scoring.ts";
import type { Profile } from "./model.ts";
export const categories = {
  placement: "Диагностика",
  lesson: "Экзамен",
  lab: "Практикум",
  review: "Повторение",
};
export type Attempt = {
  at: number;
  kind: keyof typeof categories;
  subject: string;
  passed: boolean;
  errors: number;
  ovr: number;
  ratingVersion?: 2 | 3 | 4;
};
export const appendAttempt = (
  p: Profile,
  kind: Attempt["kind"],
  subject: string,
  passed: boolean,
  errors: number,
  at = Date.now(),
): Profile => ({
  ...p,
  activity: [
    ...(p.activity || []).slice(-199),
    { at, kind, subject, passed, errors, ovr: ratings(p).ovr, ratingVersion: 4 },
  ],
});
export function validActivity(value: unknown): value is Attempt[] {
  return (
    Array.isArray(value) &&
    value.length <= 200 &&
    value.every(
      (a) =>
        a &&
        Object.hasOwn(categories, a.kind) &&
        typeof a.subject === "string" &&
        a.subject.length <= 100 &&
        a.subject.length > 0 &&
        Number.isSafeInteger(a.at) &&
        a.at >= 0 &&
        a.at <= 8.64e15 &&
        typeof a.passed === "boolean" &&
        Number.isSafeInteger(a.errors) &&
        a.errors >= 0 &&
        Number.isInteger(a.ovr) &&
        a.ovr >= 0 &&
        a.ovr <= 99 &&
        (a.ratingVersion === undefined || a.ratingVersion === 2 || a.ratingVersion === 3 || a.ratingVersion === 4),
    )
  );
}
