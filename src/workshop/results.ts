import catalog from "./catalog.json" with { type: "json" };
export const workshopTasks = catalog;
export type TaskId = keyof typeof workshopTasks;
export type WorkshopResult = { seed: string; hints: number };
export type WorkshopLog = Partial<Record<TaskId, WorkshopResult>>;

function isResult(value: unknown): value is WorkshopResult {
  if (!value || typeof value !== "object") return false;
  const { seed, hints } = value as WorkshopResult;
  return (
    typeof seed === "string" &&
    /^[0-9a-f]{32}$/.test(seed) &&
    Number.isInteger(hints) &&
    hints >= 0 &&
    hints <= 3
  );
}
export function validWorkshop(value: unknown): value is WorkshopLog {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([id, r]) =>
        Object.hasOwn(workshopTasks, id) &&
        isResult(r) &&
        Object.keys(r).length === 2,
    )
  );
}
// Local JSON is untrusted. Keep only the variant and hint count, never grant OVR.
export function readResult(text: string): [TaskId, WorkshopResult] {
  const r = JSON.parse(text);
  if (
    !r ||
    r.version !== 1 ||
    typeof r.code !== "string" ||
    !Object.hasOwn(workshopTasks, r.code) ||
    !isResult({ seed: r.seed, hints: r.hints }) ||
    r.score !== 100 - 5 * r.hints ||
    !Number.isInteger(r.checks) ||
    r.checks < 2 ||
    ![r.finding, r.impact].every(
      (t) => typeof t === "string" && t.trim().length >= 12 && t.length <= 500,
    ) ||
    !Array.isArray(r.evidence) ||
    !Array.isArray(r.retest) ||
    r.evidence.length < 2 ||
    r.evidence.length > 10 ||
    r.retest.length !== r.evidence.length ||
    !r.evidence.every(
      (row: Record<string, unknown>, i: number) =>
        row &&
        typeof row.request === "string" &&
        typeof row.response === "string" &&
        r.retest[i]?.request === row.request &&
        typeof r.retest[i].response === "string" &&
        (row.response === r.retest[i].response) === (i === 0),
    )
  )
    throw Error("Нужен отчёт из мастерской.");
  return [r.code, { seed: r.seed, hints: r.hints }];
}
