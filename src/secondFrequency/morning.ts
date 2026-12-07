const message = "F2-219-KR";
export const local = (minute: number) =>
  `23:${String(minute).padStart(2, "0")}`;
export const postPulse = 44;
export const referencePulse = 48;
const postOffset = postPulse - referencePulse;
export const squareClock = local(47);
export const clinicReference = local(54);
const timeline = {
  draft: { minute: 49, name: "Черновик 219", verb: "создание", clock: "post" },
  queued: {
    minute: 50,
    name: "Очередь F2",
    verb: "поставлено в очередь, приёмник недоступен",
    clock: "post",
  },
  nearby: {
    minute: 50,
    name: "Соседняя запись очереди",
    verb: "поставлено в очередь · служебное сообщение депо о проверке освещения",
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
    verb: "подтверждено получение",
    clock: "reference",
  },
} as const;
type Event = keyof typeof timeline;
export const messageEvents = ["draft", "queued", "sent", "receipt"] as const;
type MessageEvent = (typeof messageEvents)[number];
export type MorningClue = Event | "photo" | "clockCheck";

export const receiptText = `${local(timeline.receipt.minute)}  F2 / Северное кольцо
Получено подтверждение доставки выпуска 219.
ID: ${message}`;
export const reportTimeline = `Выпуск создан в ${local(timeline.draft.minute)}, поставлен в очередь в ${local(timeline.queued.minute)} и автоматически отправлен в ${local(timeline.sent.minute)}. Данных о том, кто сидел за клавиатурой, нет.`;
export type Field = "id" | "time" | "account";
export type Pointer = { clue: MorningClue; field: Field };
export const fieldLabels = {
  id: "Идентификатор",
  time: "Время",
  account: "Учётная запись",
};
export const leads = {
  identity: {
    word: "Вера",
    note: "Что стоит в подписи? Найди акт передачи смены у Веры и проверь, что черновик говорит об авторе.",
  },
  event: {
    word: "отправила",
    note: "Что за событие в квитанции? Сопоставь её с записью о доставке на посту.",
  },
  chronology: {
    word: "после окончания смены",
    note: "Можно ли сравнить часы в двух записях? Найди акт у Веры и проверь часы поста.",
  },
} as const;
export type Lead = keyof typeof leads;
export type Resolution = "visit" | "call" | "tell" | "close";
export const draftLine = "Вера отправила выпуск после окончания смены.";

export function card(
  id: MorningClue,
  normalized: boolean,
): { name: string; text: string; fields: Partial<Record<Field, string>> } {
  if (id === "photo")
    return {
      name: "Фотография Лёхи",
      text: `Зелёные часы на площади показывают ${squareClock}. Связанная со снимком запись клиники — ${clinicReference} по серверу. Площадь отстаёт на семь минут.`,
      fields: { time: squareClock },
    };
  if (id === "clockCheck")
    return {
      name: "Диагностика часов поста",
      text: `Проверка SYNC-8 · один импульс. Компьютер поста ${local(postPulse)}, эталон станции ${local(referencePulse)}.`,
      fields: { time: local(postPulse) },
    };
  const entry = timeline[id];
  const stamp = local(entry.minute + (entry.clock === "post" ? postOffset : 0));
  const when =
    normalized && entry.clock === "post"
      ? ` → ${local(entry.minute)} по эталону`
      : "";
  return {
    name: entry.name,
    text: `${stamp}${when} · ${entry.clock === "post" ? "часы поста" : "опорное время"} · ${entry.verb}`,
    fields: {
      time: stamp,
      ...(id === "handoff"
        ? {}
        : { id: id === "nearby" ? "F2-220-DEP" : message }),
      ...(id === "draft" ? { account: "vera.shift" } : {}),
    },
  };
}

type Answers = Partial<Record<0 | 1 | 2, number>>;
export type Morning = {
  found: MorningClue[];
  links: [MessageEvent, MessageEvent][];
  normalized: boolean;
  replayed: boolean;
  accepted: boolean;
  answers?: Answers;
  lead?: Lead;
  forecast?: "wait" | "send" | "skipped";
  demo?: "ready" | "received";
  attached?: boolean;
  identityClaim?: "account" | "vera";
  method?: "visit" | "call";
  told?: boolean;
  closed?: boolean;
  notice?: string;
};
export const freshMorning = (): Morning => ({
  found: [],
  links: [],
  normalized: false,
  replayed: false,
  accepted: false,
});
export type MorningAction =
  | { kind: "collect"; clue: MorningClue }
  | { kind: "lead"; lead: Lead }
  | { kind: "link"; left: Pointer; right: Pointer }
  | { kind: "normalize"; minutes: number }
  | { kind: "forecast"; forecast: NonNullable<Morning["forecast"]> }
  | { kind: "attach"; clue: MorningClue }
  | { kind: "claim"; claim: NonNullable<Morning["identityClaim"]> }
  | { kind: "search" | "replay" | "resetDemo" | "submit" };

export function collectMorning(m: Morning, ...cards: MorningClue[]): Morning {
  const found = new Set([...m.found, ...cards]);
  if (found.has("queued")) found.add("nearby");
  return { ...m, found: [...found] };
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
      return { ...collectMorning(m, a.clue), notice: undefined };
    case "lead":
      return { ...m, lead: a.lead, notice: undefined };
    case "link": {
      const { left, right } = a;
      const x = left.clue,
        y = right.clue;
      if (x === y || !m.found.includes(x) || !m.found.includes(y))
        return notice("Укажи поля в двух разных найденных документах.");
      if (left.field !== right.field)
        return notice(
          "В документах выбраны разные поля. Сопоставь одинаковые.",
        );
      const xValue = card(x, false).fields[left.field],
        yValue = card(y, false).fields[right.field];
      if (!xValue || !yValue)
        return notice("В выбранной карточке нет такого поля.");
      if (left.field === "time")
        return notice(
          xValue === yValue
            ? `${xValue} встречается у обоих сообщений. Одинаковое время не связывает записи.`
            : "Время различается, а разные этапы одного сообщения могут иметь разные отметки.",
        );
      if (left.field !== "id")
        return notice(
          "Учётная запись не связывает этапы доставки одного выпуска.",
        );
      if (xValue !== yValue || !isMessage(x) || !isMessage(y))
        return notice(
          "Идентификаторы различаются. Это два служебных сообщения.",
        );
      if (
        m.links.some(([a, b]) => (a === x && b === y) || (a === y && b === x))
      )
        return notice("Эта связь уже отмечена.");
      return {
        ...m,
        links: [...m.links, [x, y]],
        notice: `Совпал идентификатор ${xValue}.`,
      };
    }
    case "search":
      return m.links.length
        ? {
            ...collectMorning(m, ...messageEvents),
            links: [
              ["draft", "queued"],
              ["queued", "sent"],
              ["sent", "receipt"],
            ],
            notice: `По ${message} найдены черновик, очередь, отправка и квитанция. Соседнее сообщение осталось отдельно.`,
          }
        : notice("Сначала сопоставь идентификаторы двух документов.");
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
    case "forecast":
      return { ...m, forecast: a.forecast, notice: undefined };
    case "resetDemo":
      return { ...m, demo: "ready", notice: undefined };
    case "replay":
      return m.found.includes("queued")
        ? {
            ...m,
            replayed: true,
            demo: "received",
            notice:
              "Опыт проведён. Теперь приложи запись о том, что произошло вчера.",
          }
        : notice("Сначала загрузи карточку очереди.");
    case "attach":
      if (!m.replayed) return notice("Сначала проведи опыт.");
      if (!m.found.includes(a.clue) || a.clue !== "sent")
        return notice(
          "Эта карточка не фиксирует фактическую отправку. Сверь события в журнале.",
        );
      return {
        ...m,
        attached: true,
        notice:
          "Приложен журнал фактической отправки. Опыт и запись о вчерашнем событии сохранены отдельно.",
      };
    case "claim":
      return m.found.includes("draft")
        ? { ...m, identityClaim: a.claim, notice: undefined }
        : m;
    case "submit":
      if (!m.lead) return notice("Отметь сомнительное слово в черновике Дани.");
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
      if (!m.attached)
        return notice(
          "Приложи журнал фактической отправки к результату опыта.",
        );
      if (m.identityClaim !== "account")
        return notice(
          m.identityClaim === "vera"
            ? "Журнал называет учётную запись. Кто сидел за клавиатурой, он не показывает."
            : "Отметь, как указать подпись из черновика.",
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
  "nearby",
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
    (m.answers === undefined ||
      (!!m.answers &&
        typeof m.answers === "object" &&
        !Array.isArray(m.answers) &&
        Object.entries(m.answers).every(
          ([i, v]) =>
            ["0", "1", "2"].includes(i) &&
            Number.isInteger(v) &&
            v >= 0 &&
            v < 3,
        ))) &&
    (m.lead === undefined || Object.hasOwn(leads, m.lead)) &&
    (m.forecast === undefined ||
      ["wait", "send", "skipped"].includes(m.forecast)) &&
    (m.demo === undefined || ["ready", "received"].includes(m.demo)) &&
    (m.identityClaim === undefined ||
      ["account", "vera"].includes(m.identityClaim)) &&
    (m.method === undefined || ["visit", "call"].includes(m.method)) &&
    [m.attached, m.told, m.closed].every(
      (v) => v === undefined || typeof v === "boolean",
    ) &&
    (!m.attached || (m.replayed && m.found.includes("sent"))) &&
    (!m.told || (m.accepted && !!m.method)) &&
    (!m.closed || !!m.told) &&
    (m.notice === undefined ||
      (typeof m.notice === "string" && m.notice.length < 500)) &&
    (!m.normalized || m.found.includes("clockCheck")) &&
    (!m.replayed || m.found.includes("queued")) &&
    (!m.accepted ||
      (m.normalized &&
        m.replayed &&
        m.found.includes("handoff") &&
        linked(m) &&
        ((m.identityClaim === "account" && m.attached) ||
          (m.answers?.[0] === 1 &&
            m.answers?.[1] === 0 &&
            m.answers?.[2] === 2))))
  );
}
