const message = "F2-219-KR";
const local = (minute: number) => `23:${String(minute).padStart(2, "0")}`;
const postOffset = -4;
const timeline = {
  draft: { minute: 49, name: "Черновик 219", verb: "создание", clock: "post" },
  queued: {
    minute: 50,
    name: "Очередь F2",
    verb: "поставлено в очередь, приёмник недоступен",
    clock: "post",
  },
  handoff: {
    minute: 54,
    name: "Передача смены",
    verb: "Вера сдала смену",
    clock: "reference",
  },
  sent: {
    minute: 57,
    name: "Журнал доставки",
    verb: "канал восстановлен. Отправлено процессом f2-queue, вход оператора заблокирован",
    clock: "reference",
  },
  receipt: {
    minute: 58,
    name: "Квитанция приёмника",
    verb: "подтверждено получение, второй получатель — порт Кромки",
    clock: "reference",
  },
} as const;
type Event = keyof typeof timeline;
export const messageEvents = ["draft", "queued", "sent", "receipt"] as const;
type MessageEvent = (typeof messageEvents)[number];
export type MorningClue = Event | "photo" | "clockCheck";

export const receiptText = `${local(timeline.receipt.minute)}  F2 / Северное кольцо
Получено подтверждение доставки выпуска 219.
ID: ${message} · Второй получатель: порт Кромки`;
export const reportTimeline = `Выпуск создан в ${local(timeline.draft.minute)}, поставлен в очередь в ${local(timeline.queued.minute)} и автоматически отправлен в ${local(timeline.sent.minute)}. Данных о том, кто сидел за клавиатурой, нет.`;
export function card(id: MorningClue, normalized: boolean) {
  if (id === "photo")
    return {
      name: "Фотография Лёхи",
      text: "В кадре зелёные часы показывают 23:50. Подтверждение записи на приём, привязанное к этому же снимку, — 23:54 по серверу клиники. Это сверка часов площади.",
    };
  if (id === "clockCheck")
    return {
      name: "Диагностика часов поста",
      text: `Проверка SYNC-8 · один импульс на обоих устройствах. Часы поста ${local(48 + postOffset)}, эталон станции ${local(48)}. Это сверка именно компьютера поста.`,
    };
  const item = timeline[id];
  const stamp = local(item.minute + (item.clock === "post" ? postOffset : 0));
  const when =
    normalized && item.clock === "post"
      ? ` → ${local(item.minute)} по эталону`
      : "";
  return {
    name: item.name,
    text: `${stamp}${when} · ${item.clock === "post" ? "часы поста" : "опорное время"} · ${item.verb}${id === "handoff" ? "" : ` · ID ${message}`}${id === "draft" ? " · учётная запись vera.shift · перенос посадки" : ""}`,
  };
}

export const questions = [
  {
    title: "Что означает 23:58?",
    answers: [
      "Вера создала выпуск",
      "Приёмник подтвердил доставку",
      "Оператор нажал «Отправить»",
    ],
    correct: 1,
  },
  {
    title: "Как выпуск ушёл после смены?",
    answers: [
      "Служба очереди отправила его после восстановления F2",
      "Вера вернулась на пост",
      "Смещение часов отправило выпуск",
    ],
    correct: 0,
  },
  {
    title: "Что доказывает служебный аккаунт?",
    answers: [
      "Клавиатуру использовала Вера",
      "Любой журнал на посту указывает на Веру",
      "Запись связывает действие с аккаунтом. Личность оператора по данным не установлена",
    ],
    correct: 2,
  },
] as const;
type Answers = Partial<Record<0 | 1 | 2, number>>;
export type Morning = {
  found: MorningClue[];
  links: [MessageEvent, MessageEvent][];
  normalized: boolean;
  replayed: boolean;
  accepted: boolean;
  answers: Answers;
  notice?: string;
};
export const freshMorning = (): Morning => ({
  found: [],
  links: [],
  normalized: false,
  replayed: false,
  accepted: false,
  answers: {},
});
export type MorningAction =
  | { kind: "collect"; clue: MorningClue }
  | {
      kind: "link";
      cards: [MorningClue, MorningClue];
      field: "id" | "time" | "account";
    }
  | { kind: "normalize"; minutes: number }
  | { kind: "answer"; index: 0 | 1 | 2; choice: number }
  | { kind: "replay" | "submit" };

export function collectMorning(m: Morning, ...cards: MorningClue[]): Morning {
  return { ...m, found: [...new Set([...m.found, ...cards])] };
}
const isMessage = (id: MorningClue): id is MessageEvent =>
  messageEvents.some((e) => e === id);
export function linked(m: Morning) {
  const component = new Set<MessageEvent>(["draft"]);
  for (let i = 0; i < messageEvents.length; i++)
    for (const [a, b] of m.links) {
      if (component.has(a) || component.has(b)) {
        component.add(a);
        component.add(b);
      }
    }
  return component.size === messageEvents.length;
}
export function proceed(m: Morning, a: MorningAction): Morning {
  if (m.accepted) return m;
  const notice = (line: string) => ({ ...m, notice: line });
  switch (a.kind) {
    case "collect":
      return collectMorning(m, a.clue);
    case "link": {
      const [left, right] = a.cards;
      if (left === right || !m.found.includes(left) || !m.found.includes(right))
        return notice("Выбери две разные найденные карточки.");
      if (a.field !== "id" || !isMessage(left) || !isMessage(right))
        return notice(
          "Эта пара не подтверждает общее сообщение по выбранному полю. Проверь идентификаторы.",
        );
      if (
        m.links.some(
          ([a, b]) =>
            (a === left && b === right) || (a === right && b === left),
        )
      )
        return notice("Эта связь уже отмечена.");
      return {
        ...m,
        links: [...m.links, [left, right]],
        notice: `Совпал идентификатор ${message}.`,
      };
    }
    case "normalize":
      if (!m.found.includes("clockCheck"))
        return notice(
          "Фото подсказывает гипотезу. Нужна сверка часов самого поста.",
        );
      return a.minutes === -postOffset
        ? {
            ...m,
            normalized: true,
            notice: "К времени поста прибавлены четыре минуты.",
          }
        : notice("Сопоставь один импульс на посту и на эталоне.");
    case "replay":
      return m.found.includes("queued")
        ? {
            ...m,
            replayed: true,
            notice:
              "На учебной копии канал F2 восстановлен. Очередь отправила выпуск автоматически, рабочее место осталось заблокировано.",
          }
        : notice("Сначала загрузи карточку очереди.");
    case "answer":
      return {
        ...m,
        answers: { ...m.answers, [a.index]: a.choice },
        notice: undefined,
      };
    case "submit":
      if (!m.found.includes("handoff"))
        return notice(
          "Нужен акт передачи смены. Спроси Веру у восточного входа.",
        );
      if (!m.normalized)
        return notice(
          "Прежде чем утверждать, когда создали выпуск, приведи часы поста к опорному времени.",
        );
      if (!linked(m))
        return notice(
          "Свяжи черновик, очередь, отправку и квитанцию по идентификатору.",
        );
      if (!m.replayed)
        return notice(
          "Воспроизведи восстановление связи с заблокированным рабочим местом.",
        );
      if (questions.some((q, i) => m.answers[i as 0 | 1 | 2] !== q.correct))
        return notice(
          "Вывод должен различать создание, отправку и приём. Проверь, что позволяет утверждать подпись аккаунта.",
        );
      return { ...m, accepted: true, notice: undefined };
  }
}
const clueIds: MorningClue[] = [
  "draft",
  "queued",
  "handoff",
  "sent",
  "receipt",
  "photo",
  "clockCheck",
];
export function validMorning(v: unknown): v is Morning {
  if (!v || typeof v !== "object") return false;
  const m = v as Morning;
  return (
    Array.isArray(m.found) &&
    new Set(m.found).size === m.found.length &&
    m.found.every((id) => clueIds.includes(id)) &&
    Array.isArray(m.links) &&
    m.links.length <= 6 &&
    m.links.every(
      (pair) =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        pair[0] !== pair[1] &&
        pair.every((id) => isMessage(id) && m.found.includes(id)),
    ) &&
    ["normalized", "replayed", "accepted"].every(
      (key) => typeof m[key as "normalized"] === "boolean",
    ) &&
    !!m.answers &&
    typeof m.answers === "object" &&
    !Array.isArray(m.answers) &&
    Object.entries(m.answers).every(
      ([i, v]) =>
        ["0", "1", "2"].includes(i) && Number.isInteger(v) && v >= 0 && v < 3,
    ) &&
    (m.notice === undefined ||
      (typeof m.notice === "string" && m.notice.length < 500)) &&
    (!m.normalized || m.found.includes("clockCheck")) &&
    (!m.replayed || m.found.includes("queued")) &&
    (!m.accepted ||
      (m.normalized &&
        m.replayed &&
        m.found.includes("handoff") &&
        linked(m) &&
        questions.every((q, i) => m.answers[i as 0 | 1 | 2] === q.correct)))
  );
}
