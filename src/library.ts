import { appLessons, tracks, type Lesson, type Track } from "./course.ts";
import { decode, fresh, type Profile } from "./model.ts";
export type Library = { profile: Profile; modules: Lesson[]; progressResetId?: string };

export function resetProgress(library: Library, id: string): Library {
  return { ...library, profile: { ...fresh(), name: library.profile.name }, progressResetId: id };
}
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
function string(v: unknown, max = 8000): string {
  if (typeof v !== "string" || !v.trim() || v.length > max)
    throw Error("Пустое или слишком длинное текстовое поле.");
  return v.trim();
}
function choices(v: unknown): string[] {
  if (!Array.isArray(v) || v.length < 2 || v.length > 8)
    throw Error("Нужно от 2 до 8 вариантов ответа.");
  const result = v.map((s) => string(s, 600));
  if (new Set(result).size !== result.length)
    throw Error("Варианты ответа повторяются.");
  return result;
}
function index(v: unknown, max: number): number {
  if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v >= max)
    throw Error("Неверный индекс правильного ответа.");
  return v;
}
function lesson(v: unknown): Lesson {
  if (!object(v)) throw Error("Ожидался объект занятия.");
  const id = string(v.id, 64),
    track = string(v.track, 8);
  if (!/^private-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    throw Error(
      "ID локального урока должен начинаться с private- и содержать строчные латинские буквы, цифры или дефисы.",
    );
  if (!Object.hasOwn(tracks, track)) throw Error("Неизвестное направление.");
  const answers = choices(v.answers),
    options = choices(v.choices);
  return {
    id,
    track: track as Track,
    title: string(v.title, 100),
    ...(v.requires !== undefined ? { requires: string(v.requires, 64) } : {}),
    intro: string(v.intro),
    example: string(v.example),
    exercise: string(v.exercise),
    answers,
    correct: index(v.correct, answers.length),
    feedback: string(v.feedback),
    exam: string(v.exam),
    choices: options,
    key: index(v.key, options.length),
  };
}
export function parsePack(value: unknown, current: Lesson[] = []): Lesson[] {
  if (
    !object(value) ||
    value.version !== 1 ||
    !Array.isArray(value.modules) ||
    value.modules.length + current.length > 100
  )
    throw Error("Ожидается пакет версии 1, максимум 100 локальных занятий.");
  const incoming = value.modules.map(lesson);
  const all = [...appLessons, ...current, ...incoming],
    map = new Map(all.map((l) => [l.id, l]));
  if (map.size !== all.length) throw Error("Такой ID занятия уже есть.");
  for (const l of incoming) {
    const seen = new Set<string>();
    let node: Lesson | undefined = l;
    while (node?.requires) {
      if (seen.has(node.id)) throw Error("Найдена циклическая зависимость.");
      seen.add(node.id);
      node = map.get(node.requires);
      if (!node) throw Error("Отсутствует обязательный навык для " + l.title);
    }
  }
  return incoming;
}
export function restore(value: unknown): Library {
  if (
    !object(value) ||
    value.format !== "cyberrank-backup" ||
    value.version !== 1
  )
    throw Error("Неизвестный формат резервной копии.");
  const modules = parsePack(value);
  const profile = decode(JSON.stringify(value.profile), [
    ...appLessons,
    ...modules,
  ]);
  return { profile, modules };
}
export const backup = ({ profile, modules }: Library) => ({
  format: "cyberrank-backup",
  version: 1,
  profile,
  modules,
});
export function toFile(value: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function removeModule(lib: Library, id: string): Library {
  if (!lib.modules.some((l) => l.id === id))
    throw Error("Локальный модуль не найден.");
  if (lib.profile.completed.includes(id))
    throw Error("По этому модулю сохранён прогресс.");
  if (lib.modules.some((l) => l.requires === id))
    throw Error("От этого модуля зависят другие занятия.");
  if (lib.profile.placementSession?.topics.some((topic) => topic.id === id))
    throw Error("Модуль используется в диагностике. Сбросьте попытку в разделе «Экзамены» перед удалением.");
  const modules = lib.modules.filter((l) => l.id !== id);
  const profile = { ...lib.profile };
  if (profile.exams?.[id]) {
    profile.exams = { ...profile.exams };
    delete profile.exams[id];
  }
  if (profile.placementAttempts?.[id]) {
    profile.placementAttempts = { ...profile.placementAttempts };
    delete profile.placementAttempts[id];
  }
  return { ...lib, modules, profile };
}
