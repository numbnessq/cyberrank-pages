export type LabDecision = "allow" | "deny";
export type PolicyLab = {
  id: string;
  lesson: string;
  title: string;
  brief: string;
  cases: { id: string; input: string; expected: LabDecision; reason: string }[];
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

export function evaluatePolicy(
  lab: PolicyLab,
  decisions: Record<string, string>,
) {
  return lab.cases.map((item) => ({
    ...item,
    passed: decisions[item.id] === item.expected,
  }));
}
