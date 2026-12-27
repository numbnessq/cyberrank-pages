import { run, type Sandbox } from "../linuxLab.ts";

import { printLog } from "./labs/track.ts";
export * from "./labs/track.ts";

// Isolated teaching LAN. One prefix, one router and two reachable services.
export function officeTask(step: number, variant: number) {
  const prefix = [24, 26, 26, 27][step];
  const size = 2 ** (32 - prefix);
  const start = (([0, 1, 1, 4][step] + variant) % (256 / size)) * size;
  const gateway = start + 1,
    printer = start + 12;
  const remote = step >= 2;
  const address = (n: number) => "192.168.10." + n;
  return {
    prefix,
    size,
    start,
    end: start + size - 1,
    gateway,
    printer,
    remote,
    address,
    target: remote ? "192.168.20.8" : address(printer),
    initial:
      step === 0
        ? printer
        : step === 1
          ? (start + size + 8) % 256
          : step === 2
            ? start + 7
            : start,
  };
}
export function deliver(
  task: ReturnType<typeof officeTask>,
  host: string,
  via: string,
) {
  const { start, end, size, gateway, printer, remote, address, target } = task;
  const fail = (message: string) => ({ ok: false, message });
  const valid = (x: string) => /^(0|[1-9]\d{0,2})$/.test(x) && Number(x) <= 255;
  if (!valid(host))
    return fail("Введи последнее число IPv4 от 0 до 255 без ведущих нулей.");
  const n = Number(host);
  if (n === gateway || n === printer)
    return fail(
      "Конфликт адресов. Этот IP уже у " +
        (n === gateway ? "шлюза." : "принтера.") +
        " Выбери свободный адрес.",
    );
  if (n % size === 0 || n % size === size - 1)
    return fail(
      n % size === 0
        ? "Это начало блока, адрес сети. Для ноутбука нужно число внутри блока."
        : "Это последний адрес блока. Он зарезервирован для широковещательной передачи.",
    );
  if (n < start || n > end) {
    const low = Math.floor(n / size) * size;
    return fail(
      "Ноутбук оказался в блоке " +
        low +
        "–" +
        (low + size - 1) +
        ". Найди блок из " +
        size +
        " адресов, куда попадает принтер.",
    );
  }
  if (remote && via !== String(gateway))
    return fail(
      via === String(printer)
        ? "Это принтер. Он принимает задания печати, но не пересылает пакеты в другие сети."
        : "Локальный адрес подходит. Для другой сети нужен адрес интерфейса роутера со стороны ноутбука.",
    );
  return {
    ok: true,
    message: remote
      ? "Ответ получен. Первый переход через " +
        address(gateway) +
        ". IP назначения остался " +
        target +
        (task.prefix === 27
          ? ". Сервер принял задание P-42."
          : ". Сервер доступен.")
      : "Принтер ответил. Оба адреса в блоке " +
        start +
        "–" +
        end +
        ". Пакет дошёл через коммутатор без участия роутера.",
  };
}

const journal = printLog.slice(0, 5).join("\n");
const folder = "/home/learner/print";
const source = folder + "/jobs.log";
export function officeFiles(inside = false): Sandbox {
  return {
    cwd: inside ? folder : "/home/learner",
    dirs: ["/", "/home", "/home/learner", folder, "/home/learner/report"],
    files: {
      [source]: journal,
      [folder + "/status.txt"]: "Printer 12 · office",
      "/home/learner/readme.txt": "Print logs: print/",
    },
    modes: { [source]: "644" },
  };
}
export function command(fs: Sandbox, line: string, step: number) {
  const [cmd, ...args] = line.trim().split(/\s+/);
  const allowed = ["pwd", "ls", "cd", "cat", "grep", "cp"];
  const reject = (text: string) => ({ state: fs, text, ok: false });
  if (cmd === "help") return reject(allowed.join(" · "));
  if (!allowed.includes(cmd))
    return reject(
      "В этой учебной оболочке доступны " + allowed.join(", ") + ".",
    );
  if (cmd === "pwd" && args.length)
    return reject("Для pwd не нужны аргументы.");
  const result = run(fs, line);
  if (
    cmd === "cp" &&
    Object.keys(fs.files).some((p) => result.state.files[p] !== fs.files[p])
  )
    return reject("Исходные файлы защищены. Сохрани копию в каталоге report.");
  const ok = [
    cmd === "pwd" && result.text === fs.cwd,
    cmd === "ls" &&
      result.text.includes("print/") &&
      result.text.includes("report/"),
    cmd === "cd" &&
      args.length === 1 &&
      result.state.cwd === folder &&
      !result.text,
    cmd === "cat" && result.text === journal,
    cmd === "grep" &&
      result.text ===
        journal
          .split("\n")
          .filter((l) => l.includes("P-42"))
          .join("\n"),
    cmd === "cp" &&
      result.state !== fs &&
      result.state.files["/home/learner/report/jobs.log"] === journal &&
      result.state.files[source] === journal,
  ][step];
  return { ...result, ok };
}
