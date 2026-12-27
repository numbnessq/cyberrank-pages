import { run, type Sandbox } from "../../linuxLab.ts";
import type { Reply } from "./httpSession.ts";

export const caseId = "R-807";
const log = [
  "09:21:02 R-805  P-45  lena   SUBMIT    ALLOW",
  "09:22:05 R-806  P-46  max    SUBMIT    ALLOW",
  "09:22:11 R-807  P-45  hall   CANCEL    DENY",
  "09:22:11 R-808  P-45  hall   DETAILS   DENY",
  "09:22:14 R-809  P-46  max    STATUS    ALLOW",
];
export const recording = () => {
  const rows: Reply[] = [
    {
      method: "GET",
      path: "/desk",
      status: 200,
      headers: { "Content-Type": "text/html" },
      body: "<main>Очередь печати</main>",
    },
    {
      method: "POST",
      path: "/desk/cancel",
      status: 403,
      headers: { "Content-Type": "application/json", "X-Request-ID": caseId },
      body: '{"error":"forbidden"}',
    },
    {
      method: "GET",
      path: "/desk/details",
      status: 403,
      headers: { "Content-Type": "application/json", "X-Request-ID": "R-808" },
      body: '{"error":"forbidden"}',
    },
  ];
  return {
    rows,
    key: 1,
    section: "headers" as const,
    answer: caseId,
    label: "Идентификатор запроса отмены",
    action: "Открыть запись",
    summary: "Общий компьютер · 09:22",
    finding:
      "Сервер отклонил запрос отмены. Его идентификатор сохранён для сверки с журналом. Номер документа в записи браузера не виден.",
  };
};

export function auditFiles(): Sandbox {
  return {
    cwd: "/logs",
    dirs: ["/", "/logs"],
    files: { "/logs/access.log": log.join("\n") },
    modes: { "/logs/access.log": "444" },
  };
}
export function lookup(fs: Sandbox, line: string) {
  const [cmd, term] = line.trim().split(/\s+/);
  if (!["ls", "cat", "grep"].includes(cmd))
    return {
      state: fs,
      ok: false,
      text: "Доступны ls, cat и grep. Журнал access.log открыт для чтения.",
    };
  const result = run(fs, line);
  return {
    ...result,
    ok: cmd === "grep" && term === caseId && result.text === log[2],
  };
}
