export type LabDecision = "allow" | "deny";
type PolicyCase = { id: string; input: string; expected: LabDecision; reason: string };
export type PolicyLab = {
  id: string;
  lesson: string;
  title: string;
  brief: string;
  cases: PolicyCase[];
};
export const policyLabs: PolicyLab[] = [
  {
    id: "lab-http-evidence",
    lesson: "off-http-evidence",
    title: "Проверка HTTP-свидетельств",
    brief:
      "Решите, достаточно ли каждой записи для вывода «экспорт завершён». Для зачёта нужны связанные свидетельства и подтверждённый результат.",
    cases: [
      {
        id: "h1",
        input: "R51: HTTP 202; R51: export=completed",
        expected: "allow",
        reason: "Совпадающий идентификатор связывает принятие и завершение.",
      },
      {
        id: "h2",
        input: "R52: HTTP 202; R52: export=queued",
        expected: "deny",
        reason: "Очередь подтверждает ожидание обработки.",
      },
      {
        id: "h3",
        input: "R53: HTTP 202; R96: export=completed",
        expected: "deny",
        reason: "Запись завершения относится к другой операции.",
      },
      {
        id: "h4",
        input: "R54: HTTP 200; R54: export=failed",
        expected: "deny",
        reason:
          "Результат бизнес-операции зафиксирован отдельно от статуса HTTP.",
      },
    ],
  },
  {
    id: "lab-session-policy",
    lesson: "off-session",
    title: "Отзыв и истечение сессии",
    brief:
      "Настройте ожидаемое решение сервера для каждого состояния. Защищённый просмотр разрешён владельцу с действующей сессией.",
    cases: [
      {
        id: "s1",
        input: "Владелец · сессия активна",
        expected: "allow",
        reason: "Владелец и действующее состояние подтверждены.",
      },
      {
        id: "s2",
        input: "Владелец · сессия отозвана при выходе",
        expected: "deny",
        reason: "Сервер применяет отзыв на защищённом действии.",
      },
      {
        id: "s3",
        input: "Владелец · срок сессии истёк",
        expected: "deny",
        reason: "Истёкшая сессия больше не подтверждает доступ.",
      },
      {
        id: "s4",
        input: "Владелец · новая сессия после входа",
        expected: "allow",
        reason: "Регрессия должна сохранить доступ после повторного входа.",
      },
    ],
  },
  {
    id: "lab-access-policy",
    lesson: "off-access-matrix",
    title: "Регрессия матрицы доступа",
    brief:
      "Редактор может изменить свой черновик. Рецензенту доступно чтение назначенного материала. Остальные операции запрещены. Заполните ожидаемые результаты для регрессионного набора.",
    cases: [
      {
        id: "a1",
        input: "Редактор · свой черновик · изменение",
        expected: "allow",
        reason: "Разрешены роль, действие и принадлежность.",
      },
      {
        id: "a2",
        input: "Редактор · чужой черновик · изменение",
        expected: "deny",
        reason: "Для изменения проверяется владелец.",
      },
      {
        id: "a3",
        input: "Рецензент · назначенный материал · чтение",
        expected: "allow",
        reason: "Правило явно допускает чтение назначенного материала.",
      },
      {
        id: "a4",
        input: "Рецензент · назначенный материал · изменение",
        expected: "deny",
        reason: "Право чтения не распространяется на изменение.",
      },
      {
        id: "a5",
        input: "Редактор · свой опубликованный материал · изменение",
        expected: "deny",
        reason: "Правило изменения ограничено черновиками.",
      },
    ],
  },
  {
    id: "lab-workflow-policy",
    lesson: "off-workflow",
    title: "Проверка процесса публикации",
    brief:
      "Публикация разрешена редактору только после действующего независимого согласования. При отказе запись должна остаться в исходном состоянии.",
    cases: [
      {
        id: "w1",
        input: "Редактор · согласовано другим сотрудником · публикация",
        expected: "allow",
        reason: "Соблюдены условия роли и независимого согласования.",
      },
      {
        id: "w2",
        input: "Редактор · согласование отозвано · публикация",
        expected: "deny",
        reason: "Отозванное согласование не действует.",
      },
      {
        id: "w3",
        input: "Редактор · собственное согласование · публикация",
        expected: "deny",
        reason: "Согласование должно быть независимым.",
      },
      {
        id: "w4",
        input: "Наблюдатель · действующее согласование · публикация",
        expected: "deny",
        reason: "Согласование не выдаёт наблюдателю право публикации.",
      },
    ],
  },
];

const retryCases: Record<string, PolicyCase[]> = {
  "lab-http-evidence": [
    { id: "h5", input: "R71: HTTP 202; R71: export=cancelled", expected: "deny", reason: "Отмена завершает обработку без результата." },
    { id: "h6", input: "R72: HTTP 202 job=J19; J19: export=completed", expected: "allow", reason: "Идентификатор задания связывает ответ и итог." },
    { id: "h7", input: "R73: HTTP 200; файл относится к более раннему R60", expected: "deny", reason: "Старый файл не подтверждает текущий экспорт." },
    { id: "h8", input: "R74: HTTP 202; R74: export=completed checksum=ok", expected: "allow", reason: "Связанная запись фиксирует успешный результат." },
  ],
  "lab-session-policy": [
    { id: "s5", input: "Действующая сессия · документ принадлежит другой учётной записи", expected: "deny", reason: "Сессия подтверждает личность, но не право на объект." },
    { id: "s6", input: "Владелец · старую сессию отозвали, текущая выдана позже", expected: "allow", reason: "Проверяется действительная текущая сессия." },
    { id: "s7", input: "Владелец · запись о текущей сессии отсутствует", expected: "deny", reason: "Подтверждённой сессии нет." },
    { id: "s8", input: "Владелец · продление до истечения подтверждено сервером", expected: "allow", reason: "Сервер подтвердил текущий срок действия." },
  ],
  "lab-access-policy": [
    { id: "a6", input: "Редактор · его документ передан коллеге · изменение", expected: "deny", reason: "Владелец определяется текущим состоянием объекта." },
    { id: "a7", input: "Рецензент · назначение снято · чтение", expected: "deny", reason: "Для чтения требуется текущее назначение." },
    { id: "a8", input: "Редактор · переданный ему черновик · изменение", expected: "allow", reason: "Редактор стал владельцем черновика." },
    { id: "a9", input: "Рецензент · переназначенный ему материал · чтение", expected: "allow", reason: "Действующее назначение разрешает чтение." },
  ],
  "lab-workflow-policy": [
    { id: "w5", input: "Редактор · согласование другой записи · публикация", expected: "deny", reason: "Решение должно относиться к текущей записи." },
    { id: "w6", input: "Редактор · независимое согласование получено повторно после отзыва", expected: "allow", reason: "Нынешнее решение действует и независимо." },
    { id: "w7", input: "Редактор · принятое независимое решение действует до конца дня", expected: "allow", reason: "Указанный срок ещё продолжается." },
    { id: "w8", input: "Редактор · проверка согласования завершилась тайм-аутом", expected: "deny", reason: "Явное разрешение отсутствует." },
  ],
};

export function policyRound(lab: PolicyLab, round: number): PolicyLab {
  return round % 2 && retryCases[lab.id] ? { ...lab, cases: retryCases[lab.id] } : lab;
}

export function evaluatePolicy(
  lab: PolicyLab,
  decisions: Record<string, string>,
) {
  return lab.cases.map((item) => ({
    ...item,
    passed: decisions[item.id] === item.expected,
  }));
}
