import { run, type Sandbox } from "../linuxLab.ts";

export const episodes = [
  {
    title: "Найти студию",
    lesson: "dns",
    source: "https://www.rfc-editor.org/rfc/rfc1035#section-3.4.1",
    speaker: "Мира",
    role: "дежурная по сети",
    line: "Слышишь музыку? Это архив вчерашнего эфира. Нам нужна живая студия. Её имя — studio.radio.test. Я запрошу адрес, а ты переключишь приёмник.",
    concept:
      "Запись DNS типа A связывает имя узла с IPv4-адресом. Два имени могут вести на разные машины.",
  },
  {
    title: "Подключить пульт",
    lesson: "tcp",
    source: "https://www.rfc-editor.org/rfc/rfc9293#section-3.1",
    speaker: "Тим",
    role: "звукорежиссёр",
    line: "Студию нашли. На этой машине ещё часы и архив. У меня три гнезда на пульте. Посмотри ведомость и соедини нас со службой выпуска.",
    concept:
      "На одном IP могут работать несколько служб. TCP-порт выбирает точку подключения. Номер для этой студии указан в её конфигурации.",
  },
  {
    title: "Забрать выпуск",
    lesson: "http",
    source: "https://www.rfc-editor.org/rfc/rfc9110#section-9.3",
    speaker: "Ася",
    role: "редактор эфира",
    line: "Вчерашний выпуск тоже вернёт 200. Проверь дату в моей записке и забери сегодняшний текст. Одних заголовков для эфира мало.",
    concept:
      "В HTTP путь выбирает ресурс. GET возвращает его представление, HEAD запрашивает заголовки без тела. Код 200 подтверждает успешный запрос, а актуальность проверяют по содержимому.",
  },
  {
    title: "Передать в эфир",
    lesson: "linux",
    source:
      "https://www.gnu.org/software/coreutils/manual/html_node/cp-invocation.html",
    speaker: "Тим",
    role: "звукорежиссёр",
    line: "Выпуск в каталоге inbox. Эфирный пульт читает файл live.txt из каталога air. Положи туда копию, а оригинал оставь редакции. Дальше включаю микрофон.",
    concept:
      "В Linux путь от / — абсолютный. Относительный путь начинается в текущем каталоге. cp копирует содержимое файла в указанное место.",
  },
] as const;
export type Move = { scene: number; tool: string; value: string };
export type Broadcast = { version: 1; moves: Move[] };
const edition =
  "07:00 — Паром снова ходит. Первый рейс от северной пристани в 07:30.\n";
const files = {
  "/releases/morning.txt": edition,
  "/releases/night.txt": "23:00 — Переправа закрыта до утра.\n",
};
const studio = "192.0.2.41";
export const receivers = [studio, "192.0.2.17", "192.0.2.53"];
export const ports = ["8013", "8080", "8001"];
export function initial() {
  const fs: Sandbox = {
    cwd: "/home/radio",
    dirs: ["/", "/home", "/home/radio", "/home/radio/inbox", "/home/radio/air"],
    files: {},
    modes: {},
  };
  return { scene: 0, clue: false, fs, output: "", reply: "", lastWin: "" };
}
type State = ReturnType<typeof initial>;
function advance(s: State, line: string, output: string) {
  return {
    ...s,
    scene: s.scene + 1,
    clue: false,
    lastWin: line,
    reply: "",
    output,
  };
}
export function play(s: State, m: Move): State {
  if (s.scene !== m.scene || s.scene >= episodes.length) return s;
  if (m.tool === "inspect") {
    const clues = [
      [
        "$ dig +short A studio.radio.test\n" + studio,
        "Вот ответ нашего DNS. На какую машину переключишь приёмник?",
      ],
      [
        "Ведомость студии · TCP\n8013  часы\n8080  архив записей\n8001  служба выпуска",
        "У всех трёх служб один адрес. Найди порт именно службы выпуска.",
      ],
      [
        "Редакционная записка · 06:58\nНочной выпуск: /releases/night.txt\nУтренний выпуск: /releases/morning.txt",
        "Утро уже наступило. Путь из записки можно вставить в строку запроса.",
      ],
      [
        "$ pwd\n" +
          s.fs.cwd +
          "\n$ ls /home/radio/inbox\n" +
          run(s.fs, "ls /home/radio/inbox").text,
        "Источник лежит в inbox. Пульт ждёт air/live.txt. Можешь собрать команду кнопками или ввести её сам.",
      ],
    ];
    return {
      ...s,
      clue: true,
      output: clues[s.scene][0],
      reply: clues[s.scene][1],
    };
  }
  if (m.tool === "tune" && s.scene === 0 && receivers.includes(m.value)) {
    if (m.value !== studio)
      return {
        ...s,
        output: "Приёмник → " + m.value,
        reply:
          m.value === receivers[1]
            ? "Опять вчерашняя музыка. Это машина архива. Сверь адрес с ответом DNS."
            : "Это наш узел времени. Какой адрес DNS вернул именно для studio.radio.test?",
      };
    if (!s.clue)
      return {
        ...s,
        reply:
          "Прежде чем фиксировать адрес в эфирном листе, сверь его с записью DNS.",
      };
    return advance(
      s,
      "Мира: Приёмник на адресе студии. Имя в эфирном листе оставляем: адрес ещё может измениться.",
      "studio.radio.test → " + studio,
    );
  }
  if (m.tool === "connect" && s.scene === 1 && ports.includes(m.value)) {
    const output =
      "TCP " + studio + ":" + m.value + " · соединение установлено";
    if (m.value !== "8001")
      return {
        ...s,
        output,
        reply:
          m.value === "8080"
            ? "Есть соединение, но я слышу архив. Ведомость подскажет, где работает служба выпуска."
            : "В наушниках сигнал точного времени. Соединение исправно, а служба другая.",
      };
    return advance(
      s,
      "Тим: Служба выпуска на линии. TCP-соединение есть. Теперь попроси у редакции нужный файл.",
      output,
    );
  }
  if ((m.tool === "GET" || m.tool === "HEAD") && s.scene === 2) {
    const body = Object.hasOwn(files, m.value)
      ? files[m.value as keyof typeof files]
      : undefined;
    const output =
      m.tool +
      " " +
      m.value +
      " HTTP/1.1\nHost: studio.radio.test:8001\n\n" +
      (body === undefined
        ? "HTTP/1.1 404 Not Found\nContent-Length: 0"
        : "HTTP/1.1 200 OK\nContent-Type: text/plain; charset=utf-8\nContent-Length: " +
          new TextEncoder().encode(body).length +
          "\n\n" +
          (m.tool === "GET" ? body : ""));
    if (body === undefined || m.tool === "HEAD" || body !== edition)
      return {
        ...s,
        output,
        reply:
          body === undefined
            ? "Служба отвечает. Код 404 означает, что такого пути у неё нет. Сверь путь с запиской."
            : m.tool === "HEAD"
              ? "Вижу заголовки. Чтобы ведущая получила сам текст, запрашивай его методом GET."
              : "Текст получен, но это ночной выпуск. Слушатели ждут утреннее расписание.",
      };
    return advance(
      {
        ...s,
        fs: { ...s.fs, files: { "/home/radio/inbox/morning.txt": body } },
      },
      "Ася: Текст про первый паром совпал с утренней сводкой. Я сохранила ответ в inbox/morning.txt.",
      output,
    );
  }
  if (m.tool === "shell" && s.scene === 3) {
    const { state: fs, text } = run(s.fs, m.value);
    const output = "$ " + m.value + "\n" + text;
    if (
      fs.files["/home/radio/air/live.txt"] === edition &&
      fs.files["/home/radio/inbox/morning.txt"] === edition
    )
      return advance(
        { ...s, fs },
        "Ася: В эфире Радио «Пристань»! Первый паром отходит в половине восьмого. Спасибо, смена.",
        output,
      );
    return {
      ...s,
      fs,
      output,
      reply: text
        ? "Посмотри на вывод консоли. Пульт ждёт копию в air/live.txt."
        : "Команда выполнена. Для эфира нужен файл air/live.txt с утренним текстом.",
    };
  }
  return s;
}
export function validBroadcast(v: unknown): v is Broadcast {
  if (
    !v ||
    typeof v !== "object" ||
    !("version" in v) ||
    v.version !== 1 ||
    !("moves" in v) ||
    !Array.isArray(v.moves) ||
    v.moves.length > 512
  )
    return false;
  return v.moves.every(
    (m) =>
      m &&
      Number.isInteger(m.scene) &&
      m.scene >= 0 &&
      m.scene < 4 &&
      ["inspect", "tune", "connect", "GET", "HEAD", "shell"].includes(m.tool) &&
      typeof m.value === "string" &&
      m.value.length <= 256,
  );
}
export function resume(b?: Broadcast) {
  return (b?.moves ?? []).reduce(play, initial());
}
export function record(
  b: Broadcast | undefined,
  m: Move,
): Broadcast | undefined {
  const before = resume(b);
  if (play(before, m) === before) return b;
  const moves = [...(b?.moves ?? []), m];
  if (!validBroadcast({ version: 1, moves }))
    throw Error("Журнал заполнен. Начните репетицию заново.");
  return { version: 1, moves };
}
