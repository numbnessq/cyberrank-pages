export type Engagement = { firstWin?: true; policyLab?: true; daily?: string[]; frozenDay?: string };

export type LogPuzzle = { task: string; log: readonly string[]; hint: string; followup: string; answer: string; explanation: string };

export const firstPuzzle: LogPuzzle = {
  task: "Найдите флаг в ответе, который архив действительно выдал.",
  log: [
    "GET /archive   403 —",
    "GET /status    200 ok",
    "GET /archive   200 FLAG{BRONZE}",
  ],
  hint: "Код 200 означает, что запрос выполнен. Проверьте путь /archive.",
  followup: "Нужна последняя строка. Скопируйте значение целиком, вместе с FLAG и фигурными скобками.",
  answer: "FLAG{BRONZE}",
  explanation: "Код 403 означает отказ, а 200 означает успешный запрос. Путь /archive помог выбрать нужную строку среди успешных ответов. В рабочем журнале чувствительные данные следует скрывать.",
};

export function puzzleSolved(puzzle: LogPuzzle, value: string) {
  return value.trim().toUpperCase() === puzzle.answer.toUpperCase();
}

export function validEngagement(value: unknown): value is Engagement {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entry = value as Engagement;
  return (entry.firstWin === undefined || entry.firstWin === true) &&
    (entry.policyLab === undefined || entry.policyLab === true) &&
    (entry.daily === undefined || (Array.isArray(entry.daily) && entry.daily.length <= 3660 &&
      entry.daily.every(validDay) && new Set(entry.daily).size === entry.daily.length)) &&
    (entry.frozenDay === undefined || validDay(entry.frozenDay));
}

function validDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T12:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
