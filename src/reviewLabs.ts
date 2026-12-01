type Facts = { public?: true; owner?: true; editor?: true; permission?: "yes" | "no" | "timeout" | "unavailable" };
type Check = { id: string; fixture: string; expected: string; facts: Facts };
type Change = { name: string; decision: string; allow: (facts: Facts) => boolean };
export type ReviewLab = {
  id: string;
  name: string;
  title: string;
  requirement: string;
  code: string;
  checks: Check[];
  hiddenChecks: Check[];
  changes: readonly [Change, Change, Change];
  outputs: readonly [string, string];
  explanation: string;
};

export const reviewLabs: ReviewLab[] = [
  {
    id: "review-document-policy",
    name: "Ревью прав документа",
    title: "Приёмка правил чтения документов",
    requirement: "Учебный каталог: черновик может читать только владелец, опубликованную карточку могут читать все. Определите, какие проверки выявляют нарушение, затем проверьте исправление.",
    code: "Политика каталога v1\nЕсли карточка опубликована → открыть\nЕсли роль «Редактор» → открыть\nИначе → отказать",
    checks: [
      { id: "A1", fixture: "Владелец с ролью «Редактор» читает черновик", expected: "Открыто", facts: { owner: true, editor: true } },
      { id: "A2", fixture: "Другой редактор читает черновик", expected: "Отказ", facts: { editor: true } },
      { id: "A3", fixture: "Читатель открывает опубликованную карточку", expected: "Открыто", facts: { public: true } },
      { id: "A4", fixture: "Читатель без отношения к объекту читает черновик", expected: "Отказ", facts: {} },
      { id: "A5", fixture: "Владелец без роли «Редактор» читает черновик", expected: "Открыто", facts: { owner: true } },
    ],
    hiddenChecks: [
      { id: "A6", fixture: "Владелец после публикации открывает свою карточку", expected: "Открыто", facts: { owner: true, public: true } },
      { id: "A7", fixture: "Редактор читает опубликованный материал коллеги", expected: "Открыто", facts: { editor: true, public: true } },
    ],
    changes: [
      { name: "Оставить проверку роли", decision: "Опубликованное доступно всем, черновик доступен любому редактору.", allow: (facts) => !!(facts.public || facts.editor) },
      { name: "Проверять владельца черновика", decision: "Опубликованное доступно всем. Черновик доступен только владельцу.", allow: (facts) => !!(facts.public || facts.owner) },
      { name: "Оставить чтение только владельцу", decision: "Для любого состояния карточки чтение разрешено только владельцу.", allow: (facts) => !!facts.owner },
    ],
    outputs: ["Отказ", "Открыто"],
    explanation: "Роль показывает общую возможность работать с каталогом. Проверка владения защищает конкретный черновик. Отдельный тест публикации сохраняет предусмотренное чтение.",
  },
  {
    id: "review-publication-failure",
    name: "Ревью отказа публикации",
    title: "Проверка состояния после сбоя",
    requirement: "Каталог должен публиковать запись только после проверки разрешения. Отказ и тайм-аут должны оставить черновик без изменений. Изучите результаты контрольных случаев и проверьте новый порядок действий.",
    code: "Публикация v1\nПроверить разрешение\nЕсли получен явный отказ → завершить\nОстальные результаты → опубликовать",
    checks: [
      { id: "B1", fixture: "Получено разрешение", expected: "Опубликовано", facts: { permission: "yes" } },
      { id: "B2", fixture: "Получен явный отказ", expected: "Черновик", facts: { permission: "no" } },
      { id: "B3", fixture: "Проверка разрешения завершилась тайм-аутом", expected: "Черновик", facts: { permission: "timeout" } },
    ],
    hiddenChecks: [
      { id: "B4", fixture: "Служба согласований недоступна", expected: "Черновик", facts: { permission: "unavailable" } },
      { id: "B5", fixture: "Решение ещё не поступило", expected: "Черновик", facts: {} },
    ],
    changes: [
      { name: "Запрещать публикацию только при явном отказе", decision: "При отказе сохраняется черновик. Для остальных результатов выполняется публикация.", allow: (facts) => facts.permission !== "no" },
      { name: "Публиковать только после явного разрешения", decision: "Разрешение включает публикацию. Тайм-аут и отказ оставляют черновик.", allow: (facts) => facts.permission === "yes" },
      { name: "Всегда оставлять запись черновиком", decision: "Все исходы сохраняют черновик.", allow: () => false },
    ],
    outputs: ["Черновик", "Опубликовано"],
    explanation: "При неопределённом результате защищённое изменение ждёт явного разрешения. Приёмка проверяет и состояние после отказа, и возможность штатной публикации.",
  },
];

export function runReviewChecks(lab: ReviewLab, change: 0 | 1 | 2, fullSuite = false) {
  const checks = fullSuite ? [...lab.checks, ...lab.hiddenChecks] : lab.checks;
  return checks.map((check) => {
    const actual = lab.outputs[Number(lab.changes[change].allow(check.facts))];
    return { ...check, actual, passed: actual === check.expected };
  });
}
