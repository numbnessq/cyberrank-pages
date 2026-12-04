import { attackLessons, appliedPracticeLessons } from "./attackCurriculum.ts";
import { careerLessons } from "./careerCurriculum.ts";
import { owaspLessons } from "./owaspCurriculum.ts";
import { globalLessons } from "./globalCurriculum.ts";
import { webLessons } from "./webAssessment.ts";
import { applied } from "./applied.ts";
import { foundations } from "./foundations.ts";
import { electiveLessons } from "./electives.ts";
export const tracks = {
  NET: "Сети",
  SYS: "Системы",
  WEB: "Веб-безопасность",
  OFF: "Пентест",
  DEF: "Защита",
  DEV: "Разработка",
};
export type Track = keyof typeof tracks;
export type Lesson = {
  id: string;
  title: string;
  track: Track;
  requires?: string;
  intro: string;
  example: string;
  exercise: string;
  answers: string[];
  correct: number;
  feedback: string;
  exam: string;
  choices: string[];
  key: number;
  reading?: { label: string; url: string };
};
export const baseLessons: Lesson[] = [
  {
    id: "dns",
    title: "Как работает DNS",
    track: "NET",
    intro:
      "Браузеру нужен IP-адрес узла. Он передаёт имя резолверу, который проверяет кеш и при необходимости обращается к другим DNS-серверам. Запись A связывает имя с IPv4-адресом. Время TTL ограничивает срок хранения ответа в кеше.",
    example:
      "В ответе «atlas.test. 300 IN A 192.0.2.12» имя atlas.test связано с адресом 192.0.2.12. Резолвер может хранить эту запись до 300 секунд.",
    exercise:
      "В журнале есть строка «portal.test. 60 IN A 192.0.2.48». Какой адрес получил клиент?",
    answers: ["192.0.2.12", "192.0.2.48", "192.0.2.60"],
    correct: 1,
    feedback:
      "В записи A IPv4-адрес указан после типа записи. Число перед IN — срок кеширования.",
    exam: "Клиент получил запись A для lab.test, но страница не открылась. Что подтверждает запись?",
    choices: [
      "Для имени выбран протокол HTTPS",
      "Для имени открыт TCP-сеанс",
      "Для имени получен IPv4-адрес",
    ],
    key: 2,
    reading: { label: 'RFC 1035 · Записи DNS', url: 'https://www.rfc-editor.org/rfc/rfc1035.html' },
  },
  {
    id: "tcp",
    title: "Установление TCP-соединения",
    track: "NET",
    intro:
      "TCP устанавливает соединение перед передачей данных. Клиент отправляет SYN, сервер отвечает SYN-ACK, клиент завершает обмен ACK. Захват пакетов показывает события только в точке наблюдения.",
    example:
      "Клиент → сервер: SYN. Сервер → клиент: SYN-ACK. Клиент → сервер: ACK. Теперь стороны могут обмениваться данными приложения.",
    exercise:
      "В захвате видны SYN и ответ SYN-ACK. Какой пакет завершает установление соединения?",
    answers: ["ACK от клиента", "ACK от сервера", "PSH-ACK от клиента"],
    correct: 0,
    feedback: "Получение SYN-ACK клиент подтверждает пакетом ACK.",
    exam: "В захвате видны повторные SYN клиента, ответов нет. Какой вывод обоснован?",
    choices: [
      "Служба не приняла соединение",
      "Ответ сервера в этой точке не наблюдался",
      "Промежуточный фильтр отбросил ответ",
    ],
    key: 1,
    reading: { label: 'RFC 9293 · TCP', url: 'https://www.rfc-editor.org/rfc/rfc9293.html' },
  },
  {
    id: "http",
    title: "Чтение HTTP-ответа",
    track: "WEB",
    requires: "tcp",
    intro:
      "HTTP-запрос содержит метод и путь. Сервер отправляет статус, заголовки и иногда тело. Статус относится к конкретному запросу. Для поиска причины ошибки нужны дополнительные данные.",
    example:
      "GET /notes → HTTP/1.1 404 Not Found. Сервер ответил на запрос, но запрошенный ресурс не найден или сервер скрывает его наличие.",
    exercise:
      "Для GET /guide получен HTTP 200, а для GET /cover.png — 404. Какой ресурс стоит проверить?",
    answers: ["/guide", "/guide/cover.png", "/cover.png"],
    correct: 2,
    feedback: "Сопоставьте каждый путь с его собственным статусом.",
    exam: "Прокси ответил на GET /docs кодом 502 Bad Gateway. Что стоит проверить следующим?",
    choices: [
      "Обмен между прокси и вышестоящим сервером",
      "Обмен между браузером и DNS-резолвером",
      "Обмен между браузером и прокси до получения запроса",
    ],
    key: 0,
    reading: { label: 'RFC 9110 · Семантика HTTP', url: 'https://www.rfc-editor.org/rfc/rfc9110.html' },
  },
  ...foundations,
  ...applied,
];
export const lessons = [
  ...baseLessons,
  ...webLessons,
  ...globalLessons,
  ...owaspLessons,
  ...careerLessons,
  ...attackLessons,
  ...appliedPracticeLessons,
];
export const appLessons = [...lessons, ...electiveLessons];
export const upcoming: Record<Track, string[]> = {
  NET: [],
  SYS: [],
  WEB: [],
  OFF: [],
  DEF: [],
  DEV: [],
};
