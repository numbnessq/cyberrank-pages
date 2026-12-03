import type { Profile } from "./model.ts";
import { lessons } from "./course.ts";
import { questionBank, routeProbe, routeQuestions } from "./routeQuestions.ts";
export type Review = { due: number; attempts: number; streak: number; revealed?: string[] };
const day = 86400000;
type Item = [string, string[], number, string, examQuestionId?: string];
const authoredCards: Record<string, Item[]> = {
  cidr: [
    [
      "Какой размер у блока /28?",
      ["8", "16", "28"],
      1,
      "Остались четыре бита: 16 адресов.",
    ],
    [
      "К какому блоку /28 относится 192.0.2.63?",
      ["192.0.2.48/28", "192.0.2.64/28", "192.0.2.32/28"],
      0,
      "Октеты от 48 до 63 образуют один блок.",
    ],
  ],
  rights: [
    [
      "Что означает w в первой тройке прав обычного файла?",
      ["Выполнение группой", "Запись владельцем", "Чтение всеми"],
      1,
      "Первая тройка относится к владельцу, w даёт запись.",
    ],
    [
      "Файл имеет -r--r-----; что разрешено владельцу в обычной модели битов?",
      ["Чтение", "Запись", "Выполнение"],
      0,
      "В первой тройке установлен только r.",
    ],
  ],
  cookies: [
    [
      "Где браузер передаёт выбранные для запроса cookie?",
      ["В заголовке Cookie", "В заголовке Set-Cookie", "В заголовке Authorization"],
      0,
      "Cookie — заголовок запроса.",
    ],
    [
      "HttpOnly и Secure выполняют какую роль?",
      [
        "Оба ограничивают доступ к cookie из сценариев браузера",
        "Ограничивают разные способы доступа и передачи",
        "Оба ограничивают передачу cookie в межсайтовых запросах",
      ],
      1,
      "Для ограничения скриптов и защищённой передачи нужны разные атрибуты.",
    ],
  ],
  report: [
    [
      "Что следует записать рядом с гипотезой?",
      ["Срок выпуска отчёта", "Приоритет исправления", "Данные для её проверки"],
      2,
      "Укажите, какой источник поможет подтвердить или опровергнуть вывод.",
    ],
    [
      "Чем подтвердить исправление замечания?",
      [
        "Повторной проверкой согласованного критерия",
        "Ревью предложенного изменения без запуска проверки",
        "Закрытием задачи по сообщению владельца компонента",
      ],
      0,
      "Проверяемый критерий позволяет сравнить состояние до и после исправления.",
    ],
  ],
  events: [
    [
      "Две записи имеют разные request ID. Что нужно для вывода об одной трассе?",
      [
        "Совпадение минуты и адреса общего прокси",
        "Связующий trace ID или другая проверяемая связь",
        "Идентичный формат полей и имя сборщика журнала",
      ],
      1,
      "Разные запросы иногда входят в одну трассу; это требует подтверждения.",
    ],
    [
      "При сопоставлении источников с разными часовыми поясами что сделать сначала?",
      ["Сравнить исходные метки", "Перевести только часы без даты", "Нормализовать метки времени"],
      2,
      "Единая временная шкала помогает оценить порядок событий.",
    ],
  ],
  schema: [
    [
      "Схема требует строку. Подойдёт ли JSON null?",
      [
        "Да, это пустая строка",
        "Да, если ключ обязателен для объекта",
        "Только если схема отдельно допускает null",
      ],
      2,
      "null и строка — разные типы.",
    ],
    [
      "Почему весь пакет проверяют до записи?",
      [
        "Чтобы избежать частично сохранённых зависимостей",
        "Чтобы переупорядочить зависимости по времени загрузки",
        "Чтобы преобразовать все пропущенные значения в строки",
      ],
      0,
      "Атомарная запись сохраняет согласованность библиотеки.",
    ],
  ],
  dns: [
    [
      "Резолвер сохранил A-запись с TTL 30. После 30 секунд что требуется для свежего результата?",
      ["Получить актуальную запись", "Использовать адрес из прежней записи", "Обновить TTL у локальной копии"],
      0,
      "По истечении TTL прежняя запись теряет обычный срок действия.",
    ],
    [
      "В ответе AAAA указан адрес. Какого он семейства?",
      ["IPv4", "IPv6", "MAC"],
      1,
      "Тип AAAA представляет IPv6-адрес.",
    ],
  ],
  tcp: [
    [
      "Сервер ответил SYN-ACK. Подтверждает ли это получение HTTP-запроса?",
      ["Да, сервер принял первый запрос", "Да, если сервер слушает порт 80", "Нет, это этап TCP"],
      2,
      "Пакет относится к установлению транспортного соединения.",
    ],
    [
      "Видны SYN, SYN-ACK и ACK. Что это подтверждает в точке записи?",
      [
        "Наблюдаемый обмен установления TLS",
        "Наблюдаемый обмен установления TCP",
        "Получение ответа веб-сервера на запрос",
      ],
      1,
      "Эти флаги относятся к рукопожатию TCP.",
    ],
  ],
  http: [
    [
      "GET /photo вернул 404. Что нужно сопоставить перед выводом о всей странице?",
      [
        "Ответ на запрос HTML и ответы на ресурсы",
        "Настройки кеширования изображения и адрес его хоста",
        "Практику перенаправлений 3xx для этого ресурса",
      ],
      0,
      "У каждого запроса свой результат.",
    ],
    [
      "Какой источник поможет проверить HTTP 502, полученный от прокси?",
      [
        "Журнал разрешения имён на стороне браузера",
        "Журнал успешных входов пользователей на прокси",
        "Записи связи прокси с upstream",
      ],
      2,
      "Проверяйте обмен с вышестоящим сервером.",
    ],
  ],
  linux: [
    [
      "Из /home/ava/docs путь ../img указывает на что?",
      ["/home/img", "/home/ava/img", "/img"],
      1,
      "Один .. поднимает на уровень /home/ava.",
    ],
    [
      "Какая команда покажет содержимое текущего каталога?",
      ["pwd", "cd", "ls"],
      2,
      "ls перечисляет записи каталога.",
    ],
  ],
  scope: [
    [
      "В процессе проверки сменился владелец сервиса. Как продолжить?",
      [
        "Сверить действительность разрешения",
        "Продолжить до конца окна по старому письму",
        "Продолжить после обновления контактных данных",
      ],
      0,
      "Разрешение должно исходить от уполномоченной стороны.",
    ],
    [
      "В плане разрешено только чтение документов. Можно ли самостоятельно расширить действия?",
      [
        "Да, если новый шаг выполняется в том же сервисе",
        "Требуется согласовать изменение",
        "Да, если режим нового действия доступен в интерфейсе",
      ],
      1,
      "Допустимые действия определяет согласованный объём работ.",
    ],
  ],
  logs: [
    [
      "Метка 22:10 UTC и 01:10 UTC+3 следующего дня описывают какой интервал?",
      ["Три часа", "Сутки", "Один момент"],
      2,
      "При изменении часового пояса учитывайте переход через полночь.",
    ],
    [
      "Какая пара полей сильнее связывает события одного запроса?",
      [
        "Совпадающий IP общего шлюза",
        "Совпадающий уникальный request ID",
        "Совпадающий код результата",
      ],
      1,
      "Общий идентификатор запроса связывает его стадии.",
    ],
  ],
  json: [
    [
      "Какой JSON содержит массив чисел?",
      ["[1,2]", '["1","2"]', '"1,2"'],
      0,
      "Числа записаны без кавычек внутри массива.",
    ],
    [
      "Обязательный ключ active отсутствует. Что следует сделать при импорте?",
      [
        "Подставить случайное значение",
        "Игнорировать всю схему",
        "Показать ошибку валидации",
      ],
      2,
      "Отсутствующий обязательный ключ нарушает формат.",
    ],
  ],
};
export const cards: Record<string, Item[]> = Object.fromEntries(lessons.map((lesson) => {
  const curated = authoredCards[lesson.id];
  if (curated) return [lesson.id, curated];
  return [lesson.id, (questionBank[lesson.id]?.exam ?? []).map((entry, index): Item => {
    const { prompt, choices, key, why } = routeProbe(entry, index);
    return [prompt, choices, key, why, lesson.id + ":exam:" + (index + 2)];
  })];
}));

export function revealedReviewExams(id: string, review?: Review) {
  if (!review) return [];
  if (review.revealed) return review.revealed;
  if (authoredCards[id]) return [];
  const legacy = routeQuestions[id]?.exam;
  return legacy
    ? legacy.slice(0, review.attempts).map((_, index) => id + ":exam:" + (index + 2))
    : review.attempts >= 2 ? [id + ":exam:1"] : [];
}

export function reviewBlockedByExam(p: Profile, id: string, examQuestionId?: string) {
  const exam = p.exams?.[id];
  return !!examQuestionId && exam?.version === 2 &&
    exam.rounds.some(({ answer }) => answer === null) &&
    exam.rounds.some(({ question }) => question === examQuestionId);
}

export function schedule(p: Profile, now: number): Profile {
  const missing = p.completed.filter((id) => cards[id] && !p.reviews?.[id]);
  if (!missing.length) return p;
  return {
    ...p,
    reviews: {
      ...p.reviews,
      ...Object.fromEntries(
        missing.map((id) => [id, { due: now + day, attempts: 0, streak: 0 }]),
      ),
    },
  };
}
export function answerReview(
  p: Profile,
  id: string,
  answer: number,
  now: number,
  expected: number,
): Profile {
  const r = p.reviews?.[id],
    items = cards[id];
  if (
    !r ||
    !items ||
    !p.completed.includes(id) ||
    r.streak >= 2 ||
    now < r.due ||
    r.attempts !== expected
  )
    return p;
  const current = items[r.attempts % items.length];
  if (!current || !Number.isInteger(answer) || answer < 0 || answer >= current[1].length ||
      reviewBlockedByExam(p, id, current[4])) return p;
  const ok = current[2] === answer;
  const revealed = [...new Set([...revealedReviewExams(id, r), ...(current[4] ? [current[4]] : [])])];
  return {
    ...p,
    reviews: {
      ...p.reviews,
      [id]: {
        attempts: r.attempts + 1,
        streak: ok ? r.streak + 1 : 0,
        due: now + (ok ? 7 : 1) * day,
        ...(revealed.length ? { revealed } : {}),
      },
    },
  };
}
export function validReviews(
  v: unknown,
  p: Profile,
): v is Record<string, Review> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  return Object.entries(v).every(
    ([id, r]) =>
      p.completed.includes(id) &&
      Object.hasOwn(cards, id) &&
      r &&
      Number.isSafeInteger(r.due) &&
      r.due >= 0 &&
      r.due <= 8.64e15 &&
      Number.isSafeInteger(r.attempts) &&
      r.attempts >= 0 &&
      Number.isInteger(r.streak) &&
      r.streak >= 0 &&
      r.streak <= Math.min(2, r.attempts) &&
      (r.revealed === undefined || (Array.isArray(r.revealed) &&
        r.revealed.length <= 3 && new Set(r.revealed).size === r.revealed.length &&
        r.revealed.every((question: unknown) => [1, 2, 3].some((index) => question === id + ":exam:" + index)))),
  );
}
