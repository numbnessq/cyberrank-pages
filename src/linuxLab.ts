// All paths and file contents exist only in this exercise.
export const labId = "linux-file-preservation";
export const permissionsLabId = "linux-file-permissions";
export const linuxLabs = [
  { id: labId, name: "Linux CLI", title: "Сохранить копию журнала" },
  { id: permissionsLabId, name: "Права Linux", title: "Настроить права на журнал" },
] as const;
export type Sandbox = {
  cwd: string;
  dirs: string[];
  files: Record<string, string>;
  modes: Record<string, string>;
};
const original = "09:14Z service=reader result=ready";
export const initialFs = (): Sandbox => ({
  cwd: "/home/learner",
  dirs: ["/", "/home", "/home/learner", "/samples"],
  files: { "/samples/event.log": original },
  modes: { "/samples/event.log": "644" },
});
export const solved = (s: Sandbox) =>
  s.files["/home/learner/evidence/event.log"] === original &&
  s.files["/samples/event.log"] === original;
const restrictedLog = "/home/learner/incident.log";
export const initialPermissionsFs = (): Sandbox => ({
  ...initialFs(),
  files: { [restrictedLog]: "09:14Z req=R19 result=DENIED" },
  modes: { [restrictedLog]: "666" },
});
export const permissionsSolved = (s: Sandbox) =>
  s.modes[restrictedLog] === "640";
const defaultMode = "644";
function modeLabel(mode: string) {
  return "-" + Array.from(mode, (digit) =>
    [4, 2, 1].map((bit, i) => Number(digit) & bit ? "rwx"[i] : "-").join(""),
  ).join("");
}
function path(cwd: string, input: string) {
  const parts: string[] = [];
  for (const part of (input.startsWith("/") ? input : cwd + "/" + input).split(
    "/",
  )) {
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
  }
  return "/" + parts.join("/");
}
const parent = (p: string) => p.slice(0, p.lastIndexOf("/")) || "/";
export function run(
  s: Sandbox,
  input: string,
): { state: Sandbox; text: string } {
  const [cmd, ...args] = input.trim().split(/\s+/),
    result = (text: string, state = s) => ({ text, state });
  const first = path(s.cwd, args[0] || ".");
  switch (cmd) {
    case "help":
      return result(
        "pwd · ls [-l] [путь] · cd путь · cat файл · mkdir каталог · cp источник назначение · chmod РЕЖИМ файл · grep ТЕКСТ файл",
      );
    case "pwd":
      return result(s.cwd);
    case "ls": {
      const detailed = args[0] === "-l";
      const target = detailed ? path(s.cwd, args[1] || ".") : first;
      if (args.length > (detailed ? 2 : 1))
        return result("Формат: ls [-l] [путь]");
      const format = (entry: string) => {
        const name = entry.slice(entry.lastIndexOf("/") + 1);
        if (s.dirs.includes(entry)) return name + "/";
        return detailed ? modeLabel(s.modes[entry] ?? defaultMode) + " " + name : name;
      };
      if (Object.hasOwn(s.files, target)) return result(format(target));
      if (!s.dirs.includes(target)) return result("Путь не найден.");
      const entries = [...s.dirs, ...Object.keys(s.files)].filter(
        (entry) => entry !== target && parent(entry) === target,
      );
      return result(entries.map(format).join(detailed ? "\n" : "  ") || "(пусто)");
    }
    case "cd":
      if (args.length !== 1 || !s.dirs.includes(first))
        return result("Каталог не найден.");
      return result("", { ...s, cwd: first });
    case "cat":
      return result(
        args.length === 1 && Object.hasOwn(s.files, first)
          ? s.files[first]
          : "Файл не найден.",
      );
    case "mkdir":
      if (
        args.length !== 1 ||
        !s.dirs.includes(parent(first)) ||
        s.dirs.includes(first) ||
        Object.hasOwn(s.files, first)
      )
        return result("Нужен новый каталог в существующем каталоге.");
      return result("", { ...s, dirs: [...s.dirs, first] });
    case "cp": {
      if (args.length !== 2 || !Object.hasOwn(s.files, first))
        return result("Формат: cp существующий_файл назначение");
      let dest = path(s.cwd, args[1]);
      if (s.dirs.includes(dest)) dest = path(dest, first.split("/").pop()!);
      if (
        !s.dirs.includes(parent(dest)) ||
        s.dirs.includes(dest) ||
        dest === first
      )
        return result("Проверьте путь назначения.");
      return result("", {
        ...s,
        files: { ...s.files, [dest]: s.files[first] },
        modes: { ...s.modes, [dest]: s.modes[dest] ?? defaultMode },
      });
    }
    case "chmod": {
      const target = path(s.cwd, args[1] || ".");
      if (args.length !== 2 || !/^[0-7]{3}$/.test(args[0]) || !Object.hasOwn(s.files, target))
        return result("Формат: chmod три_цифры_от_0_до_7 существующий_файл");
      return result("", { ...s, modes: { ...s.modes, [target]: args[0] } });
    }
    case "grep": {
      const target = path(s.cwd, args[1] || ".");
      if (args.length !== 2 || !Object.hasOwn(s.files, target))
        return result("Формат: grep буквальный_текст существующий_файл");
      return result(s.files[target].split("\n").filter((line) => line.includes(args[0])).join("\n") || "Совпадений нет.");
    }
    default:
      return result("Команда недоступна. Список команд: help");
  }
}
