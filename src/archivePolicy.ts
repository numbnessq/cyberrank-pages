type AccessScenario = {
  id: string;
  actor: string;
  operation: string;
  expected: boolean;
};

export const archiveScenarios: readonly AccessScenario[] = [
  { id: "reader-view", actor: "Читатель", operation: "Открыть опубликованный отчёт", expected: true },
  { id: "reader-edit", actor: "Читатель", operation: "Редактировать отчёт", expected: false },
  { id: "editor-edit", actor: "Редактор", operation: "Редактировать свой черновик", expected: true },
  { id: "editor-publish", actor: "Редактор", operation: "Опубликовать черновик", expected: false },
  { id: "owner-publish", actor: "Владелец", operation: "Опубликовать согласованный отчёт", expected: true },
  { id: "guest-view", actor: "Гость", operation: "Открыть отчёт", expected: false },
];

export const archiveHints = [
  "Отметьте разрешённые действия. Пустая строка означает запрет.",
  "Читатель просматривает, редактор меняет свой черновик. Публикация остаётся за владельцем.",
  "Разрешите читателю открыть опубликованный отчёт, редактору изменить свой черновик, владельцу опубликовать согласованный отчёт. Остальные строки оставьте пустыми.",
];

export function checkArchivePolicy(allowed: readonly string[]) {
  return archiveScenarios.map((scenario) => {
    const granted = allowed.includes(scenario.id);
    return { ...scenario, granted, passed: granted === scenario.expected };
  });
}
