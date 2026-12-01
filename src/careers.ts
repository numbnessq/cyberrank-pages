import type { Profile } from "./model.ts";

export const foundationSkills = [
  "dns",
  "tcp",
  "http",
  "linux",
  "logs",
] as const;
export const foundationLab = "network-observation";
export const careerReady = (profile: Profile) =>
  foundationSkills.every((id) => profile.completed.includes(id)) &&
  !!profile.labBadges?.includes(foundationLab);

export const careerRoutes = [
  {
    id: "blue-team",
    name: "Blue Team",
    focus: "SOC и разведка угроз",
    description:
      "Связывайте наблюдения, определяйте приоритет расследования и объясняйте, насколько надёжен вывод.",
    skills: ["events", "json"],
    lab: "blue-intelligence",
    labName: "Оценка сигнала об угрозе",
    icon: "shield",
  },
  {
    id: "red-team",
    name: "Red Team",
    focus: "Оценка защитных мер",
    description:
      "Читайте условия согласованной проверки, оценивайте качество доказательств и формулируйте критерии исправления.",
    skills: ["scope", "report"],
    lab: "red-controls",
    labName: "Разбор контроля доступа",
    icon: "target",
  },
] as const;

export const careerCases = [
  {
    id: "blue-intelligence",
    title: "Оценка сигнала об угрозе",
    track: "DEF",
    intro:
      "Внешняя сводка отмечает домен review.test. Найдите две записи, связывающие активность с конкретным устройством в интересующем временном окне.",
    events: [
      "08:05Z bulletin: domain=review.test, confidence=medium",
      "08:32Z DNS: host=WS-14, query=review.test, answer=192.0.2.40",
      "08:33Z proxy: host=WS-14, domain=review.test, disposition=blocked",
      "09:23Z DNS: host=WS-02, query=help.test",
    ],
    evidence: [1, 2],
    choices: [
      "Сводка доказывает компрометацию всей сети.",
      "WS-14 разрешил имя, а прокси заблокировал наблюдаемый запрос.",
      "На WS-02 подтверждена утечка данных.",
    ],
    key: 1,
    check: "Сверить телеметрию WS-14 и проверить, были ли другие соединения.",
    wrongChecks: [
      "Считать все устройства заражёнными.",
      "Удалить журнал прокси.",
    ],
    explain:
      "DNS и прокси связывают активность с WS-14. Блокировка одного запроса оставляет вопрос о других соединениях открытым. В сводке для SOC укажите устройство, временное окно, источники и степень уверенности.",
  },
  {
    id: "red-controls",
    title: "Разбор контроля доступа",
    track: "OFF",
    intro:
      "Команда получила протокол закрытой учебной проверки. Выберите два результата, которые стоит приложить к замечанию о контроле доступа.",
    events: [
      "План: учебная среда, роли viewer и manager, экспорт разрешён только manager.",
      "Проверка A: manager получил разрешённый экспорт.",
      "Проверка B: viewer получил экспорт, хотя матрица ролей требует отказа.",
      "Проверка C: viewer получил отказ после применения исправления.",
    ],
    evidence: [2, 3],
    choices: [
      "Записи показывают нарушение ожидаемого правила и результат повторной проверки.",
      "Получение экспорта менеджером само по себе доказывает ошибку.",
      "Исправление проверено во всех системах компании.",
    ],
    key: 0,
    check:
      "Включить в отчёт ожидаемое и наблюдаемое поведение, а в регрессионный набор — обе роли.",
    wrongChecks: [
      "Распространить вывод на все среды.",
      "Убрать условия и результаты из отчёта.",
    ],
    explain:
      "Протокол B подтверждает отклонение от матрицы ролей, протокол C — наблюдаемый результат исправления. Для регрессии сохраните проверки разрешённой и запрещённой ролей.",
  },
];
