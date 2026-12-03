import { writeFileSync } from "node:fs";
import { lessons, tracks } from "../src/course.ts";
import { examPool } from "../src/examAttempt.ts";
import { placementBank } from "../src/placementSession.ts";
import { cards } from "../src/review.ts";

const rows = lessons.map((lesson) => {
  const exam = examPool(lesson);
  return {
    lesson,
    diagnostic: placementBank(lesson).length,
    differentExamPrompts: new Set(exam.map(({ prompt }) => prompt)).size,
    input: exam.filter(({ input }) => input).length,
    reviews: cards[lesson.id].length,
  };
});

const report = [
  "# Покрытие зачётов CyberRank",
  "",
  "Обновление после аудита от 4 декабря 2026 года. Таблица строится из встроенной программы.",
  "",
  "- Тем с шестью самостоятельными вопросами диагностики: " + rows.filter(({ diagnostic }) => diagnostic >= 6).length + "/" + rows.length + ".",
  "- Тем с шестью разными формулировками экзамена: " + rows.filter(({ differentExamPrompts }) => differentExamPrompts >= 6).length + "/" + rows.length + ".",
  "- Тем с ручным вводом: " + rows.filter(({ input }) => input > 0).length + "/" + rows.length + ".",
  "- Тем с карточками отсроченного повторения: " + rows.filter(({ reviews }) => reviews > 0).length + "/" + rows.length + ".",
  "",
  "Формулировки экзамена считаются по тексту вопроса. Варианты ручного задания с другой записью, но тем же вопросом, вынесены в отдельную колонку.",
  "",
  "Перестроить таблицу можно командой `node scripts/assessment-coverage.mjs --write`.",
  "",
];

for (const [track, label] of Object.entries(tracks)) {
  report.push("## " + label, "", "| Тема | Диагностика | Формулировки экзамена | Варианты ручного ввода | Повторение |",
    "|---|---:|---:|---:|---:|");
  for (const { lesson, diagnostic, differentExamPrompts, input, reviews } of rows.filter(({ lesson }) => lesson.track === track)) {
    const title = lesson.title.replaceAll("|", "\\|");
    report.push(`| [${title}](https://numbnessq.github.io/cyberrank-pages/#${lesson.id}) | ${diagnostic} | ${differentExamPrompts} | ${input} | ${reviews} |`);
  }
  report.push("");
}
const output = report.join("\n");
if (process.argv.includes("--write")) writeFileSync(new URL("../docs/AUDIT_COVERAGE.md", import.meta.url), output);
else process.stdout.write(output);
