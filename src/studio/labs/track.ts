export const route = [
  "office",
  "shell",
  "requests",
  "streams",
  "queries",
  "signals",
  "audit",
] as const;
export type RoomId = (typeof route)[number];
export const titles = {
  office: "Как пакет находит адресата",
  shell: "Терминал и журнал печати",
  requests: "Что увидел браузер",
  streams: "Потоки и конвейеры",
  queries: "История заданий в SQL",
  signals: "Когда поднимать тревогу",
  audit: "Кто отменил печать?",
};
export const tools = {
  office: "Сетевой стенд",
  shell: "Linux",
  requests: "HTTP",
  streams: "Bash",
  queries: "SQLite",
  signals: "Мониторинг",
  audit: "Итоговая практика",
};
export const topics = {
  office: [
    "Адрес устройства",
    "Граница подсети",
    "Куда передать пакет",
    "Настройка с нуля",
  ],
  shell: [
    "Рабочий каталог",
    "Содержимое папки",
    "Переход по пути",
    "Чтение файла",
    "Поиск по журналу",
    "Сохранение копии",
  ],
  requests: [
    "Страница и данные",
    "Приём заявки",
    "Поиск сбоя",
    "Проверка результата",
  ],
  streams: [
    "Две команды",
    "Подсчёт строк",
    "Запись в файл",
    "Дополнение отчёта",
  ],
  queries: [
    "Столбцы и строки",
    "Условие отбора",
    "Последнее событие",
    "Группировка",
    "Две таблицы",
  ],
  audit: ["Запись браузера", "Журнал доступа", "Проверка по базе"],
  signals: ["Событие и оповещение", "Окно наблюдения", "Контрольная смена"],
};
export function isRoom(id: string): id is RoomId {
  return route.some((key) => key === id);
}
export type RoomProgress = Partial<Record<RoomId, number>>;
export function validRoomProgress(value: unknown): value is RoomProgress {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([key, n]) =>
        isRoom(key) && Number.isInteger(n) && n >= 0 && n <= topics[key].length,
    )
  );
}

// One shift, in local office time. The first log is a snapshot at 09:16.
export const events = [
  ["09:12", "P-41", "ACCEPTED"],
  ["09:13", "P-42", "ACCEPTED"],
  ["09:14", "P-41", "PRINTED"],
  ["09:15", "P-42", "PAPER_EMPTY"],
  ["09:16", "P-43", "QUEUED"],
  ["09:17", "P-44", "QUEUED"],
  ["09:18", "P-42", "PRINTED"],
  ["09:19", "P-43", "PRINTED"],
  ["09:20", "P-44", "PRINTED"],
  ["09:21", "P-45", "ACCEPTED"],
  ["09:22", "P-46", "ACCEPTED"],
  ["09:23", "P-45", "PAPER_EMPTY"],
  ["09:24", "P-46", "PRINTED"],
] as const;
export const jobs = [
  ["P-41", "Север", 3],
  ["P-42", "Юг", 7],
  ["P-43", "Север", 2],
  ["P-44", "Юг", 4],
  ["P-45", "Юг", 6],
  ["P-46", "Север", 1],
] as const;
export const printLog = events.map((row) => row.join("  "));
export type LabProps = { step: number; complete: () => void };
