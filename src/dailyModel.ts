import { validEngagement, type Engagement, type LogPuzzle } from "./engagement.ts";
import { electivePractice } from "./electivePractice.ts";

const dailyPuzzles: readonly LogPuzzle[] = [
  {
    task: "Найдите ID запроса, который был принят и уже готов.",
    log: ["09:10 gateway R51 202", "09:10 gateway R52 202", "09:11 worker  R52 queued", "09:12 worker  R51 ready"],
    hint: "202 означает, что запрос приняли. Готовность подтверждает строка ready.",
    followup: "Найдите ready и сопоставьте ID с одной из строк gateway.",
    answer: "R51",
    explanation: "R51 есть и на шлюзе, и в записи ready обработчика. Для R52 журнал подтверждает постановку в очередь.",
  },
  {
    task: "Какой файл не загрузился? Введите путь с начальным слешем.",
    log: ["GET /article      200", "GET /style.css    304", "GET /cover.webp   404"],
    hint: "404 означает, что ресурс не найден. 304 позволяет использовать сохранённую копию.",
    followup: "Путь находится в средней колонке строки с кодом 404.",
    answer: "/cover.webp",
    explanation: "Ошибка относится только к обложке. Основная страница вернулась со статусом 200.",
  },
  {
    task: "Введите ID события, для которого журнал подтвердил отзыв доступа.",
    log: ["E17 request=grant status=approved", "E18 request=revoke status=queued", "E19 request=revoke status=applied"],
    hint: "Ищите revoke и признак применения, а не только постановки в очередь.",
    followup: "Статус applied означает, что изменение применено.",
    answer: "E19",
    explanation: "В записи E19 отзыв применён. Для E18 есть подтверждение очереди, но нет результата.",
  },
  {
    task: "Найдите номер резервной копии, которой удалось выполнить учебное восстановление.",
    log: ["B06 copy=present restore=untested", "B07 copy=present restore=failed", "B08 copy=present restore=verified"],
    hint: "Для восстановления важен результат проверки, а не наличие файла.",
    followup: "Ищите restore=verified.",
    answer: "B08",
    explanation: "Только B08 прошла проверку восстановления. Файл копии сам по себе такого подтверждения не даёт.",
  },
  {
    task: "Введите ID предупреждения, которое дошло до панели аналитика.",
    log: ["source  A31 sent", "source  A32 sent", "parser  A31 rejected", "console A32 displayed"],
    hint: "Смотрите самый дальний подтверждённый этап, console.",
    followup: "Найдите displayed. В той же строке указан нужный ID.",
    answer: "A32",
    explanation: "Панель получила A32. A31 дошло до разбора и было отклонено.",
  },
  {
    task: "Какой идентификатор связывает успешный вход и действие приложения?",
    log: ["auth A91 login=ok", "auth A92 login=denied", "app  A91 report=opened"],
    hint: "Сопоставляйте идентификаторы, а не порядок строк.",
    followup: "У успешного входа и открытия отчёта одинаковый ID.",
    answer: "A91",
    explanation: "A91 совпадает в журнале аутентификации и приложении. A92 относится к другому событию.",
  },
  {
    task: "Введите адрес из свежей записи A для portal.test.",
    log: ["portal.test. 120 IN A    192.0.2.72", "files.test.   120 IN A    192.0.2.74", "portal.test. 120 IN AAAA 2001:db8::8"],
    hint: "Запись A хранит IPv4. AAAA хранит IPv6.",
    followup: "В строке с portal.test и типом A возьмите последнее поле.",
    answer: "192.0.2.72",
    explanation: "Имя и тип записи вместе определяют, какую строку читать. У имени может быть и IPv4, и IPv6.",
  },
];

const originalChallenges = dailyPuzzles.map((puzzle, index) => ({ id: "daily-puzzle-" + (index + 1), puzzle,
  trail: puzzle.explanation, control: "Сверьте тот же вывод по независимому журналу и проверьте, есть ли запись о конечном результате." }));
const extendedChallenges = [...originalChallenges, ...electivePractice];

const dayMs = 86400000;
const guestKey = "cyberrank.daily.v1";
const dayIndex = (key: string) => Math.floor(Date.parse(key + "T00:00:00Z") / dayMs);
const previous = (key: string, steps = 1) => new Date((dayIndex(key) - steps) * dayMs).toISOString().slice(0, 10);

export function localDay(now: Date) {
  return [String(now.getFullYear()).padStart(4, "0"), String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")].join("-");
}

export function nextMidnight(now: Date) {
  const reset = new Date(now);
  reset.setHours(24, 0, 0, 0);
  return reset;
}

export function dailyPuzzle(key: string) {
  const index = dayIndex(key);
  const pool = key > "2026-12-04" ? extendedChallenges : originalChallenges;
  return pool[((index % pool.length) + pool.length) % pool.length];
}

export function puzzleForDay(key: string) {
  return dailyPuzzle(key).puzzle;
}

export function dailyProgress(entry: Engagement | undefined, today: string) {
  const days = new Set(entry?.daily);
  let date = days.has(today) ? today : previous(today);
  let streak = 0;
  while (days.has(date) || date === entry?.frozenDay) {
    if (days.has(date)) streak++;
    date = previous(date);
  }
  return {
    done: days.has(today), streak,
    canFreeze: !entry?.frozenDay && !days.has(previous(today)) && days.has(previous(today, 2)),
  };
}

export function finishDaily(entry: Engagement | undefined, today: string): Engagement {
  return { ...entry, daily: [...new Set([...(entry?.daily ?? []), today])].sort() };
}

export function freezeDaily(entry: Engagement | undefined, today: string): Engagement {
  return dailyProgress(entry, today).canFreeze ? { ...entry, frozenDay: previous(today) } : entry ?? {};
}

export function readDailyGuest(): Engagement {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(guestKey) ?? "{}");
    if (validEngagement(data)) return { daily: data.daily, frozenDay: data.frozenDay };
  } catch {
    // The guest can still play when local storage is unavailable.
  }
  return {};
}

export function writeDailyGuest(entry: Engagement) {
  try { localStorage.setItem(guestKey, JSON.stringify(entry)); }
  catch { /* The current session can still show the earned result. */ }
}

export function clearDailyGuest() {
  try { localStorage.removeItem(guestKey); }
  catch { /* Profile progress is already saved. */ }
}

export function mergeDailyGuest(existing: Engagement | undefined, guest: Engagement): Engagement | undefined {
  if (!guest.daily?.length) return existing;
  return {
    ...existing,
    daily: [...new Set([...(existing?.daily ?? []), ...guest.daily])].sort(),
    frozenDay: existing?.frozenDay ?? guest.frozenDay,
  };
}

export function missionTitle(progress?: Engagement) {
  const earned = (progress?.daily?.length ?? 0) + Number(!!progress?.firstWin) + Number(!!progress?.policyLab);
  return earned >= 7 ? "Аналитик" : earned >= 3 ? "Наблюдатель" : "Новичок";
}
