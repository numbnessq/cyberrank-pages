import { appliedProbes } from "./appliedProbes.ts";
import { foundationProbes } from "./foundationProbes.ts";
import { lessons, type Lesson } from "./course.ts";
import type { Profile } from "./model.ts";
import { questionBank, routeProbe } from "./routeQuestions.ts";
type Probe = { prompt: string; choices: string[]; key: number; why: string };
export const probes: Record<string, Probe[]> = {
  ...foundationProbes,
  ...appliedProbes,
  dns: [
    {
      prompt:
        "В записи «docs.test. 120 IN A 192.0.2.31» какое значение ограничивает срок кеширования?",
      choices: ["120 секунд", "31 секунда", "192 секунды"],
      key: 0,
      why: "TTL расположен между именем и классом IN и измеряется в секундах.",
    },
    {
      prompt:
        "Резолвер вернул адрес для docs.test. Какое наблюдение ещё нужно, чтобы подтвердить успешную загрузку страницы?",
      choices: [
        "Ответ DNS с совпадающим IP",
        "HTTP-ответ с ожидаемым содержимым",
        "Успешное завершение TCP-обмена между браузером и хостом",
      ],
      key: 1,
      why: "DNS подтверждает разрешение имени. Результат загрузки проверяют на уровне приложения.",
    },
  ],
  tcp: [
    {
      prompt:
        "Клиент отправил SYN и получил SYN-ACK. Какую запись искать следующей в полном захвате?",
      choices: ["ACK клиента", "ACK сервера", "PSH-ACK клиента"],
      key: 0,
      why: "Клиент подтверждает SYN сервера последним ACK трёхстороннего обмена.",
    },
    {
      prompt:
        "В одной точке записи видны три SYN без ответа. Какой вывод можно включить в отчёт?",
      choices: [
        "Служба выключена",
        "Локальный фильтр отбросил входящие ответы SYN-ACK",
        "В этой точке ответ не наблюдался",
      ],
      key: 2,
      why: "Эти пакеты сами по себе не устанавливают причину. Нужны наблюдения с другой стороны соединения.",
    },
  ],
  http: [
    {
      prompt:
        "Журнал содержит GET /index → 200 и GET /logo.svg → 404. Какой запрос нужно разбирать из-за отсутствующего изображения?",
      choices: ["GET /index", "GET /logo.svg", "GET /index и GET /logo.svg"],
      key: 1,
      why: "Статус относится к своему запросу. Для logo.svg записан ответ 404.",
    },
    {
      prompt: "Прокси вернул 502. Какие данные помогут проверить причину?",
      choices: [
        "Записи DNS клиента и журнал разрешения имён",
        "Журналы исходящих запросов браузера и промежуточного кеша",
        "Журналы прокси и вышестоящего сервера",
      ],
      key: 2,
      why: "502 указывает на проблему с ответом вышестоящего сервера. Сопоставьте записи о конкретном запросе.",
    },
  ],
};
export function questionsFor(l: Lesson, alternate = false): Probe[] {
  if (!alternate && probes[l.id]) return probes[l.id];
  const independent = questionBank[l.id]?.diagnostic;
  if (independent) {
    const offset = alternate && !probes[l.id] && independent.length >= 4 ? 2 : 0;
    return independent.slice(offset, offset + 2).map((question, index) => routeProbe(question, offset + index));
  }
  return lessonProbes(l);
}
export function lessonProbes(l: Lesson): Probe[] {
  return [
    { prompt: l.exercise, choices: l.answers, key: l.correct, why: l.feedback },
    {
      prompt: l.exam,
      choices: l.choices,
      key: l.key,
      why: "Верный ответ: " + l.choices[l.key] + ". " + l.intro,
    },
  ];
}
export function creditPlacement(
  p: Profile,
  id: string,
  answers: number[],
  catalog = lessons,
  alternate = false,
  legacy = false,
): Profile {
  const l = catalog.find((l) => l.id === id);
  if (!l) return p;
  const questions = legacy ? lessonProbes(l) : questionsFor(l, alternate);
  if (
    !p.name ||
    !questions ||
    p.completed.includes(id) ||
    answers.length !== questions.length ||
    !questions.every((q, i) => q.key === answers[i])
  )
    return p;
  return markPlacement(p, id);
}

export function markPlacement(p: Profile, id: string): Profile {
  if (!p.name || p.completed.includes(id)) return p;
  return {
    ...p,
    completed: [...p.completed, id],
    placement: [...(p.placement || []), id],
  };
}
