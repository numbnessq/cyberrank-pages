import { printLog } from "./track.ts";
import { officeFiles } from "../roomPractice.ts";
import type { Sandbox } from "../../linuxLab.ts";

export const filesForStreams = (step: number) => {
  const fs = officeFiles(true);
  fs.files = { "jobs.log": printLog.join("\n") + "\n" };
  if (step === 3) fs.files["report.txt"] = report("P-42");
  return fs;
};
const report = (id: string) =>
  printLog.filter((l) => l.includes(id)).join("\n") + "\n";
const printed = printLog.filter((l) => l.includes("PRINTED"));
const usage =
  "Доступны cat, grep, wc -l, ls и операторы |, >, >>. Файл смены — jobs.log.";
export function pipeline(fs: Sandbox, line: string, step: number) {
  const fail = (text: string) => ({ text, state: fs, ok: false });
  const src = line.trim();
  if (src === "help") return fail(usage);
  if (src === "ls") return fail(Object.keys(fs.files).join("  "));
  if (!src || src.length > 240)
    return fail("Введи одну командную строку длиной до 240 символов.");
  const [commands, op, file, ...rest] = src.split(/(>>?)/).map((v) => v.trim());
  if (rest.length || (op && file !== "report.txt"))
    return fail(
      "Для записи доступен только report.txt. Исходный журнал защищён.",
    );
  const stages = commands.split("|").map((s) => s.trim());
  if (stages.some((s) => !s))
    return fail("По обе стороны от | должна стоять команда.");
  if (stages.length > 5) return fail("Собери цепочку максимум из пяти команд.");
  let out = "",
    hasCount = false,
    hasGrep = false;
  for (const [index, stage] of stages.entries()) {
    const [cmd, ...args] = stage.split(/\s+/);
    if (cmd === "grep" && (!args[0] || args.length > 2))
      return fail(
        "После grep нужен образец. Здесь поддерживается одно слово без пробелов.",
      );
    if (cmd === "wc" && args[0] !== "-l")
      return fail(
        "Используй wc -l с маленькой латинской буквой l, чтобы посчитать строки.",
      );
    if (!["cat", "grep", "wc"].includes(cmd)) return fail(usage);
    const params = args.slice(cmd === "cat" ? 0 : 1);
    if (params.length > 1)
      return fail(
        "На этом стенде команда читает один файл или данные из конвейера.",
      );
    if (params.length) {
      if (index > 0)
        return fail(
          "Файл после второй команды заменит вход из трубы. Оставь имя файла только у первой команды.",
        );
      const name = params[0].replace(/^\.\//, "");
      if (!Object.hasOwn(fs.files, name))
        return fail(
          "Нет файла " + name + ". Посмотри доступные файлы через ls.",
        );
      out = fs.files[name];
    } else if (!index)
      return fail(
        "Первая команда должна прочитать файл. Укажи jobs.log или report.txt.",
      );
    if (cmd === "grep") {
      hasGrep = true;
      const pattern = args[0].replace(/^(['"])(.+)\1$/, "$2");
      out = out
        .split("\n")
        .filter((row) => row && row.includes(pattern))
        .map((row) => row + "\n")
        .join("");
    }
    if (cmd === "wc") {
      hasCount = true;
      out =
        String(out.split("\n").length - 1) +
        (params.length ? " " + params[0] : "") +
        "\n";
    }
  }
  if (op) {
    const before = fs.files[file] ?? "";
    if (step === 3 && op === ">")
      return fail(
        "Знак > сотрёт историю P-42. Для добавления строк в конец используй >>.",
      );
    const content = (op === ">>" ? before : "") + out;
    if (content.length > 4096)
      return fail("Отчёт стал слишком большим. Начни этот шаг заново.");
    const state = { ...fs, files: { ...fs.files, [file]: content } };
    const ok =
      hasGrep &&
      ((step === 2 && op === ">" && content === report("P-42")) ||
        (step === 3 &&
          op === ">>" &&
          before === report("P-42") &&
          content === before + report("P-45")));
    const note =
      step < 2
        ? "На этом шаге выведи результат в терминал."
        : step === 3
          ? "Состав отчёта отличается. Начни шаг заново, чтобы вернуть исходную копию."
          : "Сверь содержимое через cat report.txt. Для перезаписи нужен один знак >.";
    return { state, ok, text: ok ? "" : note };
  }
  const ok =
    stages.length > 1 &&
    hasGrep &&
    ((step === 0 &&
      stages[0].startsWith("cat ") &&
      out === printed.join("\n") + "\n") ||
      (step === 1 &&
        hasCount &&
        out === printed.length + "\n" &&
        stages.at(-1)?.startsWith("wc ") === true &&
        stages.some((s) => /^grep\s+['"]?PRINTED['"]?(?:\s|$)/.test(s))));
  return { state: fs, ok, text: out.trimEnd() || "Совпадений нет." };
}
