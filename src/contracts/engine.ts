import { initialFs, run, type Sandbox } from "../linuxLab.ts";
import { contracts, type Contract } from "./content.ts";

export type Action = {
  kind:
    | "command"
    | "read"
    | "edit"
    | "reason"
    | "note"
    | "hint"
    | "check"
    | "matrix"
    | "transfer";
  value: string;
};
export type Campaign = Record<string, Action[]>;
export function start(c: Contract) {
  const fs: Sandbox = { ...initialFs(), files: { ...c.files }, modes: {} };
  for (const file of Object.keys(fs.files)) {
    const parts = file.split("/");
    for (let i = 2; i < parts.length; i++) {
      const dir = parts.slice(0, i).join("/");
      if (!fs.dirs.includes(dir)) fs.dirs.push(dir);
    }
  }
  return {
    fs,
    hints: 0,
    seen: [] as string[],
    reason: "",
    note: "",
    tested: false,
    done: false,
    confirmed: false,
    failures: 0,
    text: "",
  };
}
type State = ReturnType<typeof start>;
function resolve(fs: Sandbox, host: string) {
  for (const line of fs.files["/etc/hosts"].split("\n")) {
    const [address, ...names] = line.split("#")[0].trim().split(/\s+/);
    if (
      /^([0-9]{1,3}\.){3}[0-9]{1,3}$/.test(address) &&
      address.split(".").every((n) => Number(n) <= 255) &&
      names.includes(host)
    )
      return address;
  }
  if (host === "status.ops.test") return "192.0.2.18";
}
function portalMatrix(fs: Sandbox) {
  const rows: string[] = [];
  let ok = true;
  try {
    const policy = JSON.parse(fs.files["/srv/roles.json"]);
    for (const operation of ["summary", "export"]) {
      const roles = policy[operation];
      if (
        !Array.isArray(roles) ||
        roles.some((role) => !["staff", "auditor"].includes(role))
      )
        throw Error();
      for (const role of ["anonymous", "staff", "auditor"]) {
        const status =
          role === "anonymous" ? 401 : roles.includes(role) ? 200 : 403;
        const expected =
          role === "anonymous"
            ? 401
            : operation === "export" && role === "staff"
              ? 403
              : 200;
        rows.push(
          operation +
            " / " +
            role +
            " → " +
            status +
            " (ожидалось " +
            expected +
            ")",
        );
        ok &&= status === expected;
      }
    }
  } catch {
    return {
      ok: false,
      text: "Ошибка схемы roles.json. Нужны массивы ролей summary и export.",
    };
  }
  return { ok, text: rows.join("\n") };
}
const copy = "/home/learner/evidence/collector.log";
function verify(c: Contract, s: State) {
  if (c.environment === "workstation")
    return (
      s.fs.files[copy] === c.files[c.evidence] && s.fs.modes[copy] === "640"
    );
  if (c.environment === "resolver")
    return (
      resolve(s.fs, "status.ops.test") === "192.0.2.18" &&
      resolve(s.fs, "localhost") === "127.0.0.1" &&
      s.tested
    );
  return portalMatrix(s.fs).ok && s.tested;
}
export function step(c: Contract, s: State, a: Action): State {
  const result = (text: string, patch: Partial<State> = {}) => ({
    ...s,
    text,
    ...patch,
  });
  const seen = (p: string) => [...new Set([...s.seen, p])];
  if (a.kind === "transfer") {
    if (!s.done || s.confirmed) return s;
    const values = a.value.split("\n");
    const ok =
      values.length === c.transfer.fields.length &&
      c.transfer.fields.every(
        ([, answer], i) =>
          answer.toLowerCase() === values[i].trim().toLowerCase(),
      );
    return result(
      ok
        ? "Навык подтверждён на новых данных."
        : "Сверьте каждое поле с контрольным случаем.",
      { confirmed: ok },
    );
  }
  if (s.done) return s;
  switch (a.kind) {
    case "read":
      return Object.hasOwn(s.fs.files, a.value)
        ? result(s.fs.files[a.value], { seen: seen(a.value) })
        : s;
    case "edit":
      return c.editable
        ? result("Конфигурация сохранена.", {
            fs: { ...s.fs, files: { ...s.fs.files, [c.editable]: a.value } },
            tested: false,
          })
        : s;
    case "hint":
      return result("", { hints: Math.min(5, s.hints + 1) });
    case "note":
      return result("Запись сохранена.", { note: a.value });
    case "reason":
      return result("", { reason: a.value });
    case "check": {
      const errors = [];
      if (!s.seen.includes(c.evidence))
        errors.push("Изучите исходное свидетельство: " + c.evidence);
      if (
        c.environment === "workstation" &&
        ["/proc-snapshot/ps.txt", "/mail/change.txt"].some(
          (p) => !s.seen.includes(p),
        )
      )
        errors.push("Сопоставьте снимок процессов и заявку CHG-48.");
      if (!verify(c, s))
        errors.push("Рабочее состояние пока не подтверждено. " + c.goal);
      if (s.reason !== String(c.answer))
        errors.push("Сверьте вывод с наблюдениями.");
      return result(errors.join("\n") || c.debrief, {
        done: !errors.length,
        failures: s.failures + Number(!!errors.length),
      });
    }
    case "matrix": {
      if (c.environment !== "roles") return s;
      const m = portalMatrix(s.fs);
      return result(m.text, { tested: m.ok });
    }
    case "command": {
      const input = a.value.trim().replace(/\s+/g, " ");
      if (c.environment === "resolver") {
        if (input === "ip route")
          return result(
            "192.0.2.0/24 dev eth0 proto kernel scope link src 192.0.2.40",
          );
        if (input === "getent hosts status.ops.test")
          return result(
            resolve(s.fs, "status.ops.test")
              ? resolve(s.fs, "status.ops.test") + " status.ops.test"
              : "",
          );
        if (input === "curl -I http://status.ops.test/") {
          const addr = resolve(s.fs, "status.ops.test");
          const ok = addr === "192.0.2.18";
          return result(
            ok
              ? "HTTP/1.1 200 OK\r\nContent-Length: 42"
              : addr
                ? "curl: (7) Failed to connect"
                : "curl: (6) Could not resolve host",
            { tested: ok },
          );
        }
      }
      if (input.startsWith("cat ") && Object.hasOwn(s.fs.files, input.slice(4)))
        return step(c, s, { kind: "read", value: input.slice(4) });
      const r = run(s.fs, input);
      if (Object.keys(c.files).some((p) => r.state.files[p] !== s.fs.files[p]))
        return result(
          "Исходный файл защищён в этой модели. Для конфигурации используйте редактор.",
        );
      if (Object.keys(r.state.files).length > 64 || r.state.dirs.length > 64)
        return result("Достигнут предел учебной файловой системы.");
      // Relative paths and alternate traversal through cd use the same evidence check.
      const readFile = input.startsWith("cat ")
        ? Object.keys(c.files).find((path) => c.files[path] === r.text)
        : undefined;
      return result(r.text, {
        fs: r.state,
        seen: readFile ? seen(readFile) : s.seen,
      });
    }
  }
}
export function replay(c: Contract, actions: Action[] = []) {
  return actions.reduce((s, a) => step(c, s, a), start(c));
}
export function validCampaign(value: unknown): value is Campaign {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(
      ([id, actions]) =>
        contracts.some((c) => c.id === id) &&
        Array.isArray(actions) &&
        actions.length <= 1000 &&
        actions.every(
          (a) =>
            a &&
            [
              "read",
              "edit",
              "note",
              "reason",
              "hint",
              "command",
              "check",
              "matrix",
              "transfer",
            ].includes(a.kind) &&
            typeof a.value === "string" &&
            a.value.length <= 4096,
        ),
    )
  );
}

export function review(c: Contract, actions: Action[]) {
  let state = start(c);
  const attempts: string[] = [];
  for (const a of actions) {
    const next = step(c, state, a);
    if (!state.done && a.kind === "check" && !next.done)
      attempts.push(next.text);
    state = next;
  }
  return { evidence: state.seen, attempts };
}
