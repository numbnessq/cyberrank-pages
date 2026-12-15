import type { Profile } from "../model.ts";
import { advance, introIds } from "./progress.ts";

export const limit = 3;
export type Run = { variant: number; misses: number; waiting: boolean };
export type IntroRuns = Record<string, Run>;
export const firstRun: Run = { variant: 0, misses: 0, waiting: false };

export function validRuns(value: unknown): value is IntroRuns {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([id, r]) =>
        introIds.includes(id) &&
        r &&
        Number.isSafeInteger(r.variant) &&
        r.variant >= 0 &&
        r.variant < 1000000 &&
        Number.isInteger(r.misses) &&
        r.misses >= 0 &&
        r.misses <= limit &&
        typeof r.waiting === "boolean" &&
        (!r.waiting || r.misses > 0) &&
        (r.misses < limit || r.waiting),
    )
  );
}

type Task = {
  title: string;
  body: string;
  task: string;
  records: string[];
  choices: string[];
  answer: string;
  hint: string;
  reason: string;
};

export function challenge(id: string, variant: number): Task {
  const i = variant % 3,
    n = Math.floor(variant / 3) % 12;
  if (id === "internet") {
    const choices = [
      "Только настройки роутера",
      "Ни настройки, ни сайт",
      "И настройки, и сайт",
    ];
    return {
      title: "До какого узла дойдёт запрос?",
      body: "У ноутбука только Wi-Fi. Страница настроек хранится на роутере, сайт — на внешнем сервере. Оба работают.",
      task: "Что откроется на ноутбуке без сохранённых копий?",
      records: [
        "Ноутбук → роутер · " + (i === 1 ? "нет связи" : "есть связь"),
        "Роутер → провайдер · " + (i === 0 ? "обрыв" : "есть связь"),
        "Провайдер → сервер · есть связь",
      ],
      choices,
      answer: choices[i],
      hint: "Пройди путь от ноутбука до каждой страницы. На разрыве остановись.",
      reason: [
        "До роутера пакет доходит, но выйти в интернет не может.",
        "Нет даже первого соединения с роутером.",
        "Все три участка доступны.",
      ][i],
    };
  }
  if (id === "ip") {
    const src = 75 + n,
      dst = [154 + n, 91 + n, 127][i];
    const choices = ["Напрямую", "Через шлюз", "Адрес зарезервирован"];
    return {
      title: "Нужен ли шлюз?",
      body: "Шлюз передаёт пакеты за границы подсети. Оба устройства используют маску /26.",
      task: "Как отправить пакет одному устройству по указанному адресу?",
      records: [
        `Ноутбук · 192.0.2.${src}/26`,
        `Получатель · 192.0.2.${dst}`,
        "Размер блока · 64 адреса",
      ],
      choices,
      answer: choices[[1, 0, 2][i]],
      hint: "Найди блоки по 64 адреса, начиная с нуля. Проверь, не стоит ли получатель на границе блока.",
      reason: [
        `.${src} в блоке 64–127, а .${dst} в блоке 128–191.`,
        "Оба устройства внутри блока 64–127.",
        "Последний адрес блока 64–127 — широковещательный.",
      ][i],
    };
  }
  if (id === "dns") {
    const ttl = [60, 30, 90][i],
      elapsed = [35, 45, 70][i];
    const old = "192.0.2." + (12 + (variant % 36)),
      current = "192.0.2." + (90 + (variant % 36));
    const choices = [current, "Адреса нет", old];
    return {
      title: "Сайт переехал",
      body: "Резолвер хранит ответ до истечения TTL. Затем при следующем запросе он узнает актуальный адрес у владельца.",
      task: "Какой ответ вернёт этот резолвер сейчас?",
      records: [
        `0 с · сохранён ${old} на ${ttl} с`,
        `10 с · сайт переехал на ${current}`,
        `${elapsed} с · первый запрос после переезда`,
      ],
      choices,
      answer: elapsed < ttl ? old : current,
      hint: "Отсчёт TTL начинается с записи в кэш. Сравни возраст записи со сроком хранения.",
      reason:
        elapsed < ttl
          ? `До обновления ещё ${ttl - elapsed} с. Вернётся копия.`
          : "Срок истёк. Резолвер запросит новый адрес.",
    };
  }
  if (id === "tcp") {
    const choices = [
      "Клиент получил ответ и отправил ACK",
      "Клиент не увидел ответа",
      "Ответ получен, отправка ACK не видна",
    ];
    return {
      title: "Что доказывает журнал?",
      body: "Это запись только со стороны клиента. SYN начинает соединение, SYN-ACK — ответ сервера, ACK — подтверждение клиента.",
      task: "Что известно к концу записи?",
      records: [
        "00:00 · → SYN",
        i === 0 ? "00:01 · → SYN" : "00:01 · ← SYN-ACK",
        ...(i === 1 ? ["00:02 · → ACK"] : []),
        "00:03 · конец записи",
      ],
      choices,
      answer: choices[[1, 0, 2][i]],
      hint: "Стрелка влево означает входящее сообщение. Посмотри, что записано после него.",
      reason: [
        "Видны две отправки. Причина отсутствия ответа неизвестна.",
        "В журнале есть все три сообщения.",
        "Ответ виден, но запись обрывается до подтверждения.",
      ][i],
    };
  }
  if (id !== "http") throw Error("Нет вводного задания.");
  const folder = ["images", "media", "posters"][i],
    file = ["cover.jpg", "sunset.webp", "sky.png"][i];
  return {
    title: "Где искать поломку?",
    body: "Страница загружена по HTTPS, но у обложки неправильный путь. Сервер вернул 404.",
    task: "Собери путь от корня сайта. Начни с /, затем укажи папку и имя файла через косую черту.",
    records: [
      "GET /guide · 200 OK",
      `GET /${file} · 404`,
      `/\n├── guide\n└── ${folder}/\n    └── ${file}`,
    ],
    choices: [],
    answer: "/" + folder + "/" + file,
    hint: "Сверь название папки, имя и расширение с деревом файлов. Между ними нужен знак /.",
    reason:
      "200 OK · Обложка загружена. Соединение работало, ошибка была в пути.",
  };
}

export function updateRun(
  p: Profile,
  id: string,
  variant: number,
  event: "answer" | "retry" | "experiment",
  input = "",
): Profile {
  const key = "start/" + id;
  const r = p.introRuns?.[id] ?? firstRun;
  if (
    !introIds.includes(id) ||
    (p.study?.[key] ?? 0) < 2 ||
    r.variant !== variant
  )
    return p;
  const write = (run: Run) => ({
    ...p,
    introRuns: { ...p.introRuns, [id]: run },
  });
  if (event !== "answer") {
    if (!r.waiting || (event === "experiment") !== (r.misses === limit))
      return p;
    return write({
      variant: (variant + 1) % 999999,
      misses: event === "experiment" ? 0 : r.misses,
      waiting: false,
    });
  }
  if (r.waiting || !input.trim()) return p;
  if (input.trim() !== challenge(id, variant).answer)
    return write({ variant, misses: r.misses + 1, waiting: true });
  return advance(write({ variant, misses: 0, waiting: false }), key, 3);
}
