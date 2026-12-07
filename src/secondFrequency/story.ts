import {
  clinicReference,
  collectMorning,
  freshMorning,
  proceed,
  receiptText,
  squareClock,
  validMorning,
  type Morning,
  type MorningAction,
  type Resolution,
} from "./morning.ts";
import {
  distance,
  doorways,
  exitDoors,
  lineClear,
  migratePosition,
  locations,
  nearRadius,
  startPoint,
  walkable,
  type Place,
  type Room,
  type Entrance,
  type Point,
} from "./district.ts";
import {
  dutySheet,
  fetchIssue,
  initialEast,
  initialNorth,
  localFile,
  liveAddress,
  originalHosts,
  panelAddress,
  route,
  service,
  verifyPanels,
  type Panel,
} from "./network.ts";
import { identity, origins, type Origin } from "./origins.ts";

export const clues = {
  gate: {
    name: "Северное табло и решётка",
    debrief:
      "На снимке обещание открытого входа и опущенная решётка. Мелкая строка связывает текст с выпуском 214.",
  },
  east: {
    name: "Восточное табло",
    debrief:
      "На восточном табло время и номер выпуска отличаются. Сверь, куда обе панели обращаются за одним документом.",
  },
  receipt: {
    name: "Сервисная наклейка",
    debrief:
      "Да, снимаю версию. Хорошо, что ты туда дошёл. Северный профиль временный. Сверь локальные записи с ведомостью.",
  },
  clock: {
    name: "Фотография зелёных часов",
    debrief:
      "Часы в кадре подтверждают показание циферблата. Для привязки к точному времени нужна сверка с другим источником.",
  },
  roster: {
    name: "Действующая ведомость",
    debrief:
      "Штатное имя одно. Сравни эффективные адреса клиентов и адрес в ведомости.",
  },
  dnsNorth: {
    name: "Разрешение имени · Север",
    debrief:
      "Локальная запись может получить приоритет перед штатным DNS. Сопоставь этот адрес с адресом Востока.",
  },
  dnsEast: {
    name: "Разрешение имени · Восток",
    debrief:
      "Этот вывод фиксирует эффективный адрес восточной панели в момент проверки.",
  },
  httpNorth: {
    name: "HTTP-ответ · Север",
    debrief:
      "200 OK подтверждает, что сервер вернул документ. Свежесть проверяют по X-Edition, X-Published и самому объявлению.",
  },
  httpEast: {
    name: "HTTP-ответ · Восток",
    debrief:
      "Сравни номер выпуска с другим ответом на тот же путь. Код HTTP может совпадать при разном содержимом.",
  },
  noCache: {
    name: "Повторный запрос без кэша",
    debrief:
      "Запрос напрямую к прежнему адресу снова вернул 214. Этот выпуск хранится на резервной стороне.",
  },
  hosts: {
    name: "Локальный файл /etc/hosts",
    debrief:
      "Проверь, какое имя перекрывает штатный DNS. Соседние строки обслуживают другие функции панели.",
  },
  repair: {
    name: "Контроль после исправления",
    debrief:
      "Обе панели получают 218 по штатному имени. Диагностика локальных записей проходит.",
  },
} as const;
export type Clue = keyof typeof clues;

type Route = "escort" | "call" | "investigate";
type Hint = { request: string; reply: string };
export type Chapter = {
  response: "translation" | "joke";
  morning?: Morning;
  position: Point;
  mapVersion?: 2;
  room?: Room;
  entrance?: Entrance;
  heldDoor?: boolean;
  askedDoor?: boolean;
  receiptCompared?: boolean;
  receiptSent?: boolean;
  manualReverted?: boolean;
  channels?: Partial<Record<Panel, { dns?: string; http?: string }>>;
  deskOpened?: boolean;
  boothLead?: boolean;
  evidence: Partial<Record<Clue, string>>;
  route?: Route;
  patient: boolean;
  redirected: boolean;
  steps: number;
  hosts: string;
  manual: boolean;
  fixed: boolean;
  seenStreet: boolean;
  interview?: "rehearsal" | "during";
  finished: boolean;
  hypothesis?: "override" | "cache" | "operator";
  output: string;
  messages: Hint[];
  sent: Clue[];
};
export type Persona = { name: string; nick: string; chapter?: Chapter };
export type Stories = Partial<Record<Origin, Persona>>;
const begin = (response: Chapter["response"]): Chapter => ({
  response,
  position: startPoint,
  room: "street",
  mapVersion: 2,
  evidence: {},
  patient: false,
  redirected: false,
  steps: 0,
  hosts: originalHosts,
  manual: false,
  fixed: false,
  seenStreet: false,
  finished: false,
  output: "",
  messages: [],
  sent: [],
});

export type ConsoleAction =
  | "service"
  | "roster"
  | "hosts"
  | "dnsNorth"
  | "dnsEast"
  | "httpNorth"
  | "httpEast"
  | "noCache"
  | "manual"
  | "apply"
  | "verify";
export type StoryAction =
  | { kind: "identity"; origin: Origin; name: string; nick: string }
  | { kind: "begin"; name: string; nick: string; response: Chapter["response"] }
  | { kind: "morningStart" }
  | { kind: "morningAction"; action: MorningAction }
  | { kind: "morningReceipt" }
  | { kind: "morningResolution"; action: Resolution }
  | { kind: "move"; point: Point; place?: Place }
  | { kind: "visit"; place: Place }
  | { kind: "door"; place: Place }
  | { kind: "choose"; route: Route }
  | {
      kind:
        | "redirect"
        | "patient"
        | "interview"
        | "finish"
        | "receiptCompare"
        | "receiptSend";
    }
  | { kind: "console"; action: ConsoleAction; value?: string }
  | { kind: "hypothesis"; value: NonNullable<Chapter["hypothesis"]> }
  | { kind: "hint"; level: "where" | "attach" | "stuck"; clue?: Clue };

export const closingReceipt = receiptText;
const receipt =
  "Контроллер С-8 · 22:10\nСевер — временный профиль до замены контроллера.";
const legacyClock =
  "На фото 23:50. Служебный телефон в тот же момент показывает 23:54.";
const clockEvidence = `На фото ${squareClock}. Телефон по часам клиники в тот же момент показывает ${clinicReference}.`;
export function currentChapter(s: Chapter): Chapter {
  let chapter =
    s.mapVersion === 2
      ? s
      : {
          ...s,
          mapVersion: 2 as const,
          room: "street" as const,
          position: migratePosition(s.position),
        };
  if (chapter.evidence.clock === legacyClock)
    chapter = {
      ...chapter,
      evidence: { ...chapter.evidence, clock: clockEvidence },
    };
  const morning = chapter.morning;
  if (morning?.found.includes("queued") && !morning.found.includes("nearby"))
    chapter = { ...chapter, morning: collectMorning(morning, "nearby") };
  return chapter;
}
export function migrateStories(stories: Stories): Stories {
  const metro = stories.metro;
  if (!metro?.chapter) return stories;
  const chapter = currentChapter(metro.chapter);
  return chapter === metro.chapter
    ? stories
    : { ...stories, metro: { ...metro, chapter } };
}
const closeTo = (s: Chapter, place: Place) => {
  const target = locations[place];
  return (
    (s.room ?? "street") === target.room &&
    distance(s.position, target) <= nearRadius &&
    lineClear(s.position, target, target.room)
  );
};
function collect(s: Chapter, clue: Clue, text: string) {
  return s.evidence[clue]
    ? s
    : {
        ...s,
        evidence: { ...s.evidence, [clue]: text },
        steps: s.steps + 1,
      };
}
function investigation(s: Chapter): Chapter {
  return s.route ? s : { ...s, route: "investigate", patient: true };
}
export function displayedIssue(s: Chapter, panel: Panel) {
  return panel === "east" || s.manual
    ? initialEast
    : fetchIssue(panelAddress("north", s.hosts)).issue;
}
function resolveText(panel: Panel, hosts: string) {
  const address = panelAddress(panel, hosts) ?? "Имя не разрешено";
  return `$ getent hosts ${service}\n${address}  ${service}`;
}
function consoleStep(
  s: Chapter,
  action: ConsoleAction,
  value?: string,
): Chapter {
  if (!closeTo(s, "booth")) return s;
  if (s.fixed && (action === "manual" || action === "apply")) return s;
  const output = (text: string, clue?: Clue) => ({
    ...(clue ? collect(s, clue, text) : s),
    output: text,
  });
  switch (action) {
    case "service":
      return output(`Север: ${service}${route}\nВосток: ${service}${route}`);
    case "roster":
      return output(dutySheet, "roster");
    case "hosts":
      return output(localFile(s.hosts), "hosts");
    case "dnsNorth":
    case "dnsEast": {
      const panel = action === "dnsNorth" ? "north" : "east";
      const text = resolveText(panel, s.hosts);
      return {
        ...output(text, action),
        channels: {
          ...s.channels,
          [panel]: { ...s.channels?.[panel], dns: text },
        },
      };
    }
    case "httpNorth":
    case "httpEast": {
      const panel = action === "httpNorth" ? "north" : "east";
      const result = fetchIssue(panelAddress(panel, s.hosts));
      const next = output(result.text, result.issue ? action : undefined);
      return {
        ...next,
        manual: panel === "north" ? false : s.manual,
        manualReverted:
          s.manualReverted ||
          (panel === "north" && s.manual && result.issue?.number === 214),
        channels: {
          ...s.channels,
          [panel]: { ...s.channels?.[panel], http: result.text },
        },
      };
    }
    case "noCache": {
      const result = fetchIssue(panelAddress("north", originalHosts), true);
      return output(result.text, "noCache");
    }
    case "manual":
      return {
        ...s,
        manual: true,
        output:
          "Текст подменён до следующего штатного запроса северной панели.",
      };
    case "apply":
      if (!s.evidence.httpNorth || !s.evidence.httpEast)
        return output(
          "Сначала сними исходные HTTP-ответы обеих панелей для журнала инцидента.",
        );
      if (value === undefined || value.length > 2000) return s;
      return {
        ...s,
        hosts: value,
        manual: false,
        output:
          verifyPanels(value)
            ? "Файл сохранён. Имя службы теперь ведёт к штатному серверу. Объясни причину расхождения и запусти контроль."
            : panelAddress("north", value) !== liveAddress
              ? "Файл сохранён, но Север всё ещё не получает штатный адрес. Проверь строку signs.severin.test в редакторе."
              : "Служба объявлений доступна. Сверь остальные строки с ведомостью под редактором: часы, телеметрия и localhost тоже должны работать.",
      };
    case "verify": {
      const baseline =
        s.evidence.httpNorth &&
        s.evidence.httpEast &&
        s.evidence.dnsNorth &&
        s.evidence.dnsEast;
      const verified = verifyPanels(s.hosts);
      const text = verified
        ? "Север: 218 · Восток: 218\nШтатное разрешение имени: OK\nОстальные локальные записи: OK"
        : "Контроль не пройден. Очисти маршрут к резервной машине и сверь все остальные локальные записи с ведомостью.";
      if (!verified || !baseline || s.hypothesis !== "override") {
        return {
          ...s,
          manual: false,
          output: verified
            ? text +
              "\nСохрани ответы и разрешение имени обеих панелей, затем укажи причину в пульте."
            : text,
        };
      }
      return {
        ...output(text, "repair"),
        fixed: true,
        manual: false,
        channels: {
          north: {
            dns: resolveText("north", s.hosts),
            http: fetchIssue(panelAddress("north", s.hosts)).text,
          },
          east: {
            dns: resolveText("east", s.hosts),
            http: fetchIssue(panelAddress("east", s.hosts)).text,
          },
        },
      };
    }
  }
}

function privateHint(
  s: Chapter,
  action: Extract<StoryAction, { kind: "hint" }>,
): Hint {
  if (action.level === "attach") {
    const clue = action.clue;
    return clue && s.evidence[clue]
      ? {
          request: "Вот что я нашёл · " + clues[clue].name,
          reply:
            (clue === "gate" && s.sent.includes("east")) ||
            (clue === "east" && s.sent.includes("gate"))
              ? "На Севере 214, на Востоке 218. Это два наблюдения с улицы. Теперь сравни адреса, откуда панели забирают объявление."
              : clues[clue].debrief,
        }
      : {
          request: "Вот что я нашёл",
          reply: "К сообщению пока ничего не прикреплено.",
        };
  }
  const sent = (clue: Clue) => s.sent.includes(clue);
  const knownOverride = sent("hosts") && (sent("dnsEast") || sent("roster"));
  const request =
    action.level === "where" ? "Дань, куда смотреть?" : "Я совсем застрял";
  if (action.level === "where") {
    const reply =
      s.manualReverted && !s.fixed
        ? "Теперь мы знаем, что экран умеет показывать правильный текст. Что присылает ему старый?"
        : knownOverride
          ? "Сопоставь временную строку с ведомостью и сделай контрольный запрос по имени."
          : sent("gate") && !sent("east")
            ? "На снимке вижу 214 и 22:10. Сфотографируй экран у открытого входа за чайным киоском — тогда будет с чем сравнить."
            : sent("east") && !sent("gate")
              ? "Восточное табло показывает 218. Посмотри, что обещает табло у закрытой северной решётки."
              : sent("httpNorth") || sent("httpEast")
                ? "Есть ответ сервера. Приложи ответ второй панели и сравни номера."
                : sent("receipt")
                  ? "Сними данные обеих панелей. Посмотри, какое обращение уходит с каждой."
                  : "Ты видел закрытую решётку или прочитал, что вход закрыт? Я бы предположил, что панели подключены одинаково. Начни со снимка и номера выпуска.";
    return { request, reply };
  }
  const reply = knownOverride
    ? "На пульте удали только локальную запись signs.severin.test. Остальные строки нужны службам панели. Запусти контроль."
    : sent("httpNorth") && sent("httpEast")
      ? "Сними вывод getent для обеих панелей. Адрес покажет, откуда пришёл каждый ответ."
      : sent("gate") && sent("east")
        ? "Открой пульт в будке и запроси /current.json отдельно с каждой панели. Так сравнишь источники выпусков."
        : sent("gate")
          ? "Сходи к восточному табло и перепиши номер выпуска. Одинаковый корпус ещё ничего не говорит об источнике."
          : "Сфотографируй северное табло целиком. Мне пригодится строка с номером выпуска.";
  return { request, reply };
}

function chapterStep(s: Chapter, action: StoryAction): Chapter {
  switch (action.kind) {
    case "morningStart":
      return s.finished && !s.morning
        ? {
            ...s,
            morning: collectMorning(freshMorning(), "receipt"),
            position: startPoint,
            room: "street",
            entrance: undefined,
          }
        : s;
    case "morningReceipt":
      return s.morning
        ? { ...s, morning: collectMorning(s.morning, "receipt") }
        : s;
    case "morningResolution": {
      const morning = s.morning;
      if (!morning?.accepted || morning.closed) return s;
      const atVera = closeTo(s, "guard");
      switch (action.action) {
        case "visit":
          return morning.method
            ? s
            : { ...s, morning: { ...morning, method: "visit" } };
        case "call":
          return morning.method
            ? s
            : { ...s, morning: { ...morning, method: "call", told: true } };
        case "tell":
          return morning.method === "visit" && atVera
            ? { ...s, morning: { ...morning, told: true } }
            : s;
        case "close":
          return morning.told && (morning.method === "call" || atVera)
            ? { ...s, morning: { ...morning, closed: true } }
            : s;
      }
      return s;
    }
    case "morningAction":
      return s.morning &&
        closeTo(s, "postDesk") &&
        (action.action.kind !== "collect" ||
          ["draft", "queued", "sent", "clockCheck"].includes(
            action.action.clue,
          ))
        ? { ...s, morning: proceed(s.morning, action.action) }
        : s;
    case "move": {
      if (!walkable(action.point, s.room)) return s;
      const moved = { ...s, position: action.point };
      return action.place
        ? chapterStep(moved, { kind: "visit", place: action.place })
        : moved;
    }
    case "door": {
      if (!closeTo(s, action.place)) return s;
      if (
        action.place === "boothDoor" ||
        action.place === "clinicDoor" ||
        (action.place === "postDoor" && s.morning)
      ) {
        const { room, point } = doorways[action.place];
        return { ...s, room, position: point, entrance: action.place };
      }
      if (
        action.place === "officeExit" ||
        action.place === "receptionExit" ||
        action.place === "postExit"
      ) {
        return {
          ...s,
          room: "street",
          position: locations[s.entrance ?? exitDoors[action.place]],
          entrance: undefined,
        };
      }
      if (action.place === "swing" && s.askedDoor && !s.heldDoor) {
        return {
          ...s,
          heldDoor: true,
          boothLead: s.boothLead || !!(s.evidence.gate && s.evidence.east),
          patient: true,
          route: s.route ?? "escort",
        };
      }
      return s;
    }
    case "visit": {
      if (!closeTo(s, action.place)) return s;
      if (s.morning) {
        if (action.place === "guard")
          return { ...s, morning: collectMorning(s.morning, "handoff") };
        if (action.place === "morningFriend")
          return { ...s, morning: collectMorning(s.morning, "photo") };
        return s;
      }
      switch (action.place) {
        case "north": {
          if (s.fixed) return { ...s, seenStreet: true };
          const issue = displayedIssue(s, "north");
          return issue?.number === 214
            ? collect(
                investigation(s),
                "gate",
                `${initialNorth.text}\nВыпуск 214 · 22:10\nРешётка опущена.`,
              )
            : s;
        }
        case "east":
          return collect(
            investigation(s),
            "east",
            initialEast.text + "\nВыпуск 218 · 23:42",
          );
        case "clock":
          return collect(s, "clock", clockEvidence);
        case "booth":
          return collect(
            { ...investigation(s), deskOpened: true },
            "receipt",
            receipt,
          );
        case "guard":
        case "kiosk":
          if (action.place === "kiosk" && s.fixed)
            return { ...s, seenStreet: true };
          return s.evidence.gate && s.evidence.east
            ? { ...s, boothLead: true }
            : s;
        case "clinic":
          return {
            ...s,
            askedDoor: true,
            boothLead:
              s.boothLead ||
              !!(s.heldDoor && s.evidence.gate && s.evidence.east),
          };
        default:
          return s;
      }
    }
    case "choose":
      return !s.route && (closeTo(s, "guest") || closeTo(s, "clinic"))
        ? { ...s, route: action.route, patient: action.route !== "escort" }
        : s;
    case "patient":
      return closeTo(s, "clinic")
        ? { ...s, patient: true, route: s.route ?? "escort" }
        : s;
    case "redirect":
      return closeTo(s, "guard")
        ? collect({ ...s, redirected: true }, "receipt", receipt)
        : s;
    case "console":
      return consoleStep(s, action.action, action.value);
    case "hypothesis":
      return closeTo(s, "booth") && !s.fixed
        ? { ...s, hypothesis: action.value }
        : s;
    case "hint": {
      const message = privateHint(s, action);
      const attached =
        action.level === "attach" && action.clue && s.evidence[action.clue]
          ? action.clue
          : undefined;
      const sent =
        attached && !s.sent.includes(attached) ? [...s.sent, attached] : s.sent;
      return { ...s, sent, messages: [...s.messages, message].slice(-60) };
    }
    case "interview":
      return closeTo(s, "kitchen") &&
        s.heldDoor &&
        s.fixed &&
        s.seenStreet &&
        !s.interview
        ? { ...s, interview: s.steps >= 11 ? "during" : "rehearsal" }
        : s;
    case "receiptCompare":
    case "receiptSend":
      return s.finished
        ? {
            ...s,
            [action.kind === "receiptCompare"
              ? "receiptCompared"
              : "receiptSent"]: true,
          }
        : s;
    case "finish":
      return closeTo(s, "kitchen") && s.interview
        ? { ...s, finished: true, receiptSent: s.receiptSent ?? false }
        : s;
    default:
      return s;
  }
}
export function updateStories(
  stories: Stories | undefined,
  action: StoryAction,
): Stories {
  const saved = stories ?? {};
  if (action.kind === "identity" || action.kind === "begin") {
    const origin = action.kind === "identity" ? action.origin : "metro";
    const name = identity(action.name);
    const nick = identity(action.nick);
    if (!name || !nick || (action.kind === "begin" && saved.metro?.chapter))
      return saved;
    const chapter =
      action.kind === "begin" ? begin(action.response) : saved[origin]?.chapter;
    return { ...saved, [origin]: { name, nick, ...(chapter && { chapter }) } };
  }
  const current = saved.metro;
  if (!current?.chapter) return saved;
  const chapter = chapterStep(currentChapter(current.chapter), action);
  return chapter === current.chapter
    ? saved
    : { ...saved, metro: { ...current, chapter } };
}

export const storyCompetencies = {
  "dns-local-resolution": "DNS · локальный приоритет имён",
  "http-edition-evidence": "HTTP · проверка актуальности ответа",
} as const;
export type StoryCompetency = keyof typeof storyCompetencies;
export function confirmedStorySkills(stories?: Stories): Set<StoryCompetency> {
  const confirmed = new Set<StoryCompetency>();
  // Each chapter contributes canonical competency IDs, independent of the persona.
  const metro = stories?.metro?.chapter;
  if (metro?.fixed && verifyPanels(metro.hosts)) {
    confirmed.add("dns-local-resolution");
    confirmed.add("http-edition-evidence");
  }
  return confirmed;
}

const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, limit: number): v is string =>
  typeof v === "string" && v.length <= limit;
function validChapter(s: unknown): s is Chapter {
  return (
    object(s) &&
    (s.response === "translation" || s.response === "joke") &&
    object(s.position) &&
    typeof s.position.x === "number" &&
    typeof s.position.y === "number" &&
    (s.mapVersion === undefined
      ? Number.isFinite(s.position.x) &&
        Number.isFinite(s.position.y) &&
        s.position.x >= 0 &&
        s.position.x <= 1240 &&
        s.position.y >= 0 &&
        s.position.y <= 760
      : s.mapVersion === 2 &&
        (s.room === "street" ||
          s.room === "office" ||
          s.room === "reception" ||
          s.room === "dispatch") &&
        walkable({ x: s.position.x, y: s.position.y }, s.room) &&
        (s.room === "street"
          ? s.entrance === undefined
          : (s.entrance === "boothDoor" ||
              s.entrance === "clinicDoor" ||
              s.entrance === "postDoor") &&
            doorways[s.entrance].room === s.room) &&
        (s.heldDoor === undefined || typeof s.heldDoor === "boolean")) &&
    (s.morning === undefined ||
      (s.finished === true && validMorning(s.morning))) &&
    (s.room !== "dispatch" || s.morning !== undefined) &&
    (s.boothLead === undefined || typeof s.boothLead === "boolean") &&
    (s.deskOpened === undefined || typeof s.deskOpened === "boolean") &&
    ["askedDoor", "receiptCompared", "receiptSent", "manualReverted"].every(
      (key) => s[key] === undefined || typeof s[key] === "boolean",
    ) &&
    (s.channels === undefined ||
      (object(s.channels) &&
        Object.entries(s.channels).every(
          ([key, channel]) =>
            (key === "north" || key === "east") &&
            object(channel) &&
            [channel.dns, channel.http].every(
              (value) =>
                value === undefined ||
                (typeof value === "string" && value.length <= 2000),
            ),
        ))) &&
    object(s.evidence) &&
    Object.entries(s.evidence).every(
      ([key, value]) => Object.hasOwn(clues, key) && text(value, 2500),
    ) &&
    (s.route === undefined ||
      s.route === "escort" ||
      s.route === "call" ||
      s.route === "investigate") &&
    (s.hypothesis === undefined ||
      s.hypothesis === "override" ||
      s.hypothesis === "cache" ||
      s.hypothesis === "operator") &&
    (s.interview === undefined ||
      s.interview === "rehearsal" ||
      s.interview === "during") &&
    [
      "patient",
      "redirected",
      "manual",
      "fixed",
      "seenStreet",
      "finished",
    ].every((key) => typeof s[key] === "boolean") &&
    s.steps === Object.keys(s.evidence).length &&
    text(s.hosts, 2000) &&
    text(s.output, 3000) &&
    Array.isArray(s.sent) &&
    new Set(s.sent).size === s.sent.length &&
    s.sent.every(
      (id) =>
        typeof id === "string" &&
        Object.hasOwn(clues, id) &&
        Object.hasOwn(s.evidence as object, id),
    ) &&
    Array.isArray(s.messages) &&
    s.messages.length <= 60 &&
    s.messages.every(
      (m) => object(m) && text(m.request, 140) && text(m.reply, 500),
    ) &&
    s.fixed === !!s.evidence.repair &&
    (!s.fixed || verifyPanels(s.hosts)) &&
    (!s.seenStreet || !!s.fixed) &&
    (!s.interview || !!s.seenStreet) &&
    (!s.finished || !!s.interview)
  );
}
export function validStories(value: unknown): value is Stories {
  return (
    object(value) &&
    Object.entries(value).every(
      ([origin, persona]) =>
        Object.hasOwn(origins, origin) &&
        object(persona) &&
        text(persona.name, 24) &&
        !!persona.name.trim() &&
        text(persona.nick, 24) &&
        !!persona.nick.trim() &&
        (persona.chapter === undefined ||
          (origin === "metro" && validChapter(persona.chapter))),
    )
  );
}
