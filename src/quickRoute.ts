import { orientationBank, orientationBlocks, type OrientationQuestion } from "./orientationBank.ts";

type QuickRun = { version: 1; skipped?: true; answers: boolean[] };
export type QuickRoute = QuickRun;
export const quickQuestions = [
  ...orientationBlocks.map(({ id }) => orientationBank.find((q) => q.block === id && q.core && q.kind === "choice")!),
  ...["networks", "web"].map((id) => orientationBank.find((q) => q.block === id && q.kind === "entry")!),
] as readonly OrientationQuestion[];

export function validQuickRoute(value: unknown): value is QuickRoute {
  if (!value || typeof value !== "object") return false;
  const entry = value as QuickRoute;
  return entry.version === 1 && (entry.skipped === undefined || entry.skipped === true) &&
    Array.isArray(entry.answers) && entry.answers.length <= quickQuestions.length &&
    entry.answers.every((answer) => typeof answer === "boolean");
}

export function nextQuickAnswer(current: QuickRoute | undefined, index: number, response: string | null): QuickRoute | undefined {
  const answers = current?.answers ?? [];
  const q = quickQuestions[index];
  if (index !== answers.length || !q) return current;
  if (response !== null && q.kind === "choice" && !q.options.some(({ id }) => id === response)) return current;
  const correct = response !== null && (q.kind === "choice" ? q.correct === response :
    (q.exact ? response.trim() === q.expected : response.trim().toLowerCase() === q.expected.toLowerCase()));
  return { version: 1, answers: [...answers, correct] };
}

export function quickRecommendation(run?: QuickRoute) {
  const answers = run?.answers;
  if (!answers || answers.length !== quickQuestions.length) return undefined;
  const network = answers[0] && answers[8];
  const web = answers[1] && answers[9];
  if (!network) return { id: "dns", title: "Как работает DNS", note: "Сначала разведите поиск адреса и установление соединения." };
  if (!web) return { id: "http", title: "Чтение HTTP-ответа", note: "Основы сети можно отложить. Начните со статусов и заголовков." };
  return answers.filter(Boolean).length >= 7
    ? { id: "elective-crypto-codec", title: "Base64 и шестнадцатеричные байты", note: "Базовые темы можно отложить и перейти к дополнительной ветке." }
    : { id: "logs", title: "Как читать журнал событий", note: "Сети и веб можно отложить, а дальше полезно сверять свидетельства по журналам." };
}
