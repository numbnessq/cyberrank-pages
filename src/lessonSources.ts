import { sourcesForElective } from "./electives.ts";
import type { Lesson } from "./course.ts";

const nistTesting = { label: "NIST SP 800-115 · планирование и отчёт", url: "https://csrc.nist.gov/pubs/sp/800/115/final" };
const nistForensics = { label: "NIST SP 800-86 · форензика и анализ событий", url: "https://csrc.nist.gov/pubs/sp/800/86/final" };
const linuxPaths = { label: "Linux · разрешение пути", url: "https://man7.org/linux/man-pages/man7/path_resolution.7.html" };
const json = { label: "RFC 8259 · JSON", url: "https://www.rfc-editor.org/rfc/rfc8259.html" };
const fallback: Record<string, Lesson["reading"]> = {
  linux: linuxPaths, rights: linuxPaths, scope: nistTesting, report: nistTesting,
  logs: nistForensics, events: nistForensics, json, schema: json,
  cidr: { label: "RFC 4632 · CIDR", url: "https://www.rfc-editor.org/rfc/rfc4632.html" },
  cookies: { label: "RFC 6265 · cookie", url: "https://www.rfc-editor.org/rfc/rfc6265.html" },
};

export function lessonSources(lesson: Lesson) {
  const elective = sourcesForElective(lesson.id);
  const reading = lesson.reading ?? fallback[lesson.id];
  return elective.length ? elective : reading ? [reading] : [];
}

export function lessonIssueLink(lesson: Lesson) {
  return "https://github.com/numbnessq/cyberrank-pages/issues/new?" +
    new URLSearchParams({ title: "Ошибка в уроке «" + lesson.title + "»", body: "Тема: " + lesson.id + "\n\nОписание ошибки:\n" });
}
