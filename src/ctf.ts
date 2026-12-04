export const ctfSets = {
  evidence: { title: "Следы в данных", tasks: ["auth-ids", "http-outcome", "file-types", "permission-report", "decode-token", "strings-offsets"] },
  inventory: { title: "Инвентаризация", tasks: ["timeline", "dns-inventory", "file-hash", "archive-index", "process-chain", "listener-inventory"] },
  boundaries: { title: "Проверка границ", tasks: ["bundle-mac", "binary-header", "body-length", "group-members", "section-table", "log-rate"] },
} as const;
export type CtfSet = keyof typeof ctfSets;
export type CtfMode = "practice" | "contest";
export type CtfKey = `${CtfSet}:${CtfMode}`;
export const writeupFields = [
  ["hypothesis", "Гипотеза"],
  ["steps", "Шаги проверки"],
  ["evidence", "Доказательство"],
  ["cause", "Причина и границы вывода"],
  ["fix", "Исправление и повторная проверка"],
] as const;
export type Writeup = Record<(typeof writeupFields)[number][0], string>;
type Progress = { solvedAt?: number; forfeited?: true; wrong: number; hints: number; retryAt: number; writeup?: Writeup };
type Run = {
  version: 1;
  start: number;
  pausedAt?: number;
  pausedMs: number;
  end?: number;
  revealed?: true;
  challenge?: string;
  tasks: Record<string, Progress>;
};
export type CtfRuns = Partial<Record<CtfKey, Run>>;
export type CtfAction =
  | { kind: "pause" | "resume" | "finish" | "reveal"; now: number }
  | { kind: "start" | "prepare"; now: number; challenge: string }
  | { kind: "hint"; now: number; task: string }
  | { kind: "forfeit"; now: number; task: string }
  | { kind: "answer"; now: number; task: string; report: CtfReport }
  | { kind: "writeup"; now: number; task: string; notes: Writeup };

export const contestMs = 45 * 60 * 1000;
const retryMs = 8_000;
const emptyProgress = { wrong: 0, hints: 0, retryAt: 0 };
const validChallenge = (value: unknown) => typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const stamp = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
const validWriteup = (value: unknown): value is Writeup => object(value) &&
  writeupFields.every(([key]) => typeof value[key] === "string" && value[key].length <= 1200);

type CtfReport = { version: 1; task: string; challenge: string; execution: string; checked: number };
export function parseCtfReport(text: string): CtfReport | undefined {
  if (text.length > 256) return;
  try {
    const report: unknown = JSON.parse(text);
    if (object(report) && report.version === 1 && typeof report.task === "string" && validChallenge(report.challenge) && validChallenge(report.execution) &&
        Number.isSafeInteger(report.checked) && Number(report.checked) >= 5 && Number(report.checked) <= 16)
      return report as CtfReport;
  } catch { /* Wait for the student to paste a complete report. */ }
}

export function validCtf(value: unknown): value is CtfRuns {
  if (!object(value)) return false;
  return Object.entries(value).every(([key, candidate]) => {
    const [set, mode, extra] = key.split(":");
    if (!Object.hasOwn(ctfSets, set) || (mode !== "practice" && mode !== "contest") || extra !== undefined ||
        !object(candidate)) return false;
    const run = candidate as Partial<Run>;
    const start = run.start;
    if (run.version !== 1 || !stamp(start) || !stamp(run.pausedMs) ||
        (run.challenge !== undefined && !validChallenge(run.challenge)) ||
        (run.pausedAt !== undefined && (!stamp(run.pausedAt) || run.pausedAt < start || run.end !== undefined)) ||
        (mode === "contest" && (run.pausedMs || run.pausedAt !== undefined)) ||
        (run.end !== undefined && (!stamp(run.end) || run.end < start)) ||
        (run.revealed !== undefined && (run.revealed !== true || run.end === undefined)) || !object(run.tasks)) return false;
    const ids: readonly string[] = ctfSets[set as CtfSet].tasks;
    return Object.entries(run.tasks).every(([id, value]) => {
      if (!ids.includes(id) || !object(value)) return false;
      const progress = value as Partial<Progress>;
      return stamp(progress.wrong) && stamp(progress.hints) && progress.hints <= 3 &&
        stamp(progress.retryAt) && (progress.forfeited === undefined || (progress.forfeited === true && progress.solvedAt === undefined)) && (progress.writeup === undefined ||
          (progress.solvedAt !== undefined && validWriteup(progress.writeup))) && (progress.solvedAt === undefined ||
          (stamp(progress.solvedAt) && progress.solvedAt >= start));
    });
  });
}

export function ctfElapsed(run: Run, now: number) {
  return Math.max(0, (run.end ?? run.pausedAt ?? now) - run.start - run.pausedMs);
}

export function ctfFinished(run: Run, mode: CtfMode, now: number) {
  return run.end !== undefined || (mode === "contest" && ctfElapsed(run, now) >= contestMs);
}

export function ctfPoints(run: Run) {
  return Object.values(run.tasks).reduce((sum, task) => sum +
    (task.solvedAt === undefined ? 0 : Math.max(20, 100 - 10 * task.wrong - 15 * task.hints)), 0);
}

export function updateCtf(runs: CtfRuns, set: CtfSet, mode: CtfMode, action: CtfAction): CtfRuns {
  const key: CtfKey = `${set}:${mode}`;
  const run = runs[key];
  const now = action.now;
  const write = (value: Run) => ({ ...runs, [key]: value });
  if (action.kind === "start") {
    if (run || !validChallenge(action.challenge) || (mode === "contest" && runs[`${set}:practice`]?.revealed)) return runs;
    return write({ version: 1, start: now, pausedMs: 0, tasks: {}, challenge: action.challenge });
  }
  if (!run || now < run.start) return runs;
  const finished = ctfFinished(run, mode, now);
  if (action.kind === "prepare") return !finished && !run.challenge && validChallenge(action.challenge)
    ? write({ ...run, challenge: action.challenge }) : runs;
  if (action.kind === "writeup") {
    const task = run.tasks[action.task];
    if (task?.solvedAt === undefined || !validWriteup(action.notes)) return runs;
    return write({ ...run, tasks: { ...run.tasks, [action.task]: { ...task, writeup: action.notes } } });
  }
  if (action.kind === "reveal") {
    const contest = runs[`${set}:contest`];
    if (!finished || run.revealed || (contest && !ctfFinished(contest, "contest", now))) return runs;
    return write({ ...run, end: run.end ?? run.start + contestMs, revealed: true });
  }
  if (finished) return runs;
  if (action.kind === "finish" || (mode === "practice" && action.kind === "resume" && run.pausedAt !== undefined)) {
    const { pausedAt, ...rest } = run;
    const resumed = { ...rest, pausedMs: run.pausedMs + (pausedAt === undefined ? 0 : Math.max(0, now - pausedAt)) };
    return write(action.kind === "finish" ? { ...resumed, end: now } : resumed);
  }
  if (mode === "practice" && action.kind === "pause" && run.pausedAt === undefined)
    return write({ ...run, pausedAt: now });
  if (run.pausedAt !== undefined || !("task" in action)) return runs;
  const ids: readonly string[] = ctfSets[set].tasks;
  if (!ids.includes(action.task)) return runs;
  const task = run.tasks[action.task] ?? emptyProgress;
  if (task.solvedAt !== undefined || task.forfeited || (action.kind === "hint" && task.hints >= 3) ||
      (action.kind === "answer" && now < task.retryAt)) return runs;

  const updated = action.kind === "hint" ? { ...task, hints: task.hints + 1 } :
    action.kind === "forfeit" ? { ...task, forfeited: true as const } :
    run.challenge && action.report.task === action.task && action.report.challenge === run.challenge && validChallenge(action.report.execution) && action.report.checked >= 5
      ? { ...task, solvedAt: now } : { ...task, wrong: task.wrong + 1, retryAt: now + retryMs };
  const tasks = { ...run.tasks, [action.task]: updated };
  return write(ids.every((id) => tasks[id]?.solvedAt !== undefined || tasks[id]?.forfeited) ? { ...run, tasks, end: now } : { ...run, tasks });
}
