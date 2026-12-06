import { resolveLocalName } from "../contracts/resolver.ts";
import { initialFs, run } from "../linuxLab.ts";

export type Panel = "north" | "east";
export const service = "signs.severin.test";
export const route = "/current.json";
export const liveAddress = "192.0.2.18";
export const reserveAddress = "192.0.2.14";
const dns = { [service]: liveAddress };
export const otherHosts =
  "127.0.0.1 localhost\n192.0.2.8 clock.severin.test\n192.0.2.9 telemetry.severin.test";
export const originalHosts =
  otherHosts +
  "\n" +
  reserveAddress +
  " " +
  service +
  " # временно, до замены контроллера";
export const dutySheet = `23:42 · Ведомость Восьмого кольца
Обе панели: ${service}${route} · TCP 80
Штатный DNS: ${service} → ${liveAddress}
Активный выпуск: 218
Резервный узел снят с плановой доставки после ремонта.
Локальные записи: localhost · clock.severin.test · telemetry.severin.test
Маршрут к сервису объявлений задаёт штатный DNS.`;

const issues = {
  [reserveAddress]: {
    number: 214,
    time: "22:10",
    text: "Северный вход открыт до 00:30",
  },
  [liveAddress]: {
    number: 218,
    time: "23:42",
    text: "Северный вход закрыт. Вход через восточный вестибюль",
  },
};
export const initialNorth = issues[reserveAddress];
export const initialEast = issues[liveAddress];

export function panelAddress(panel: Panel, hosts: string) {
  return resolveLocalName(panel === "north" ? hosts : otherHosts, service, dns);
}
export function localFile(hosts: string) {
  const fs = initialFs();
  return run(
    { ...fs, files: { ...fs.files, "/etc/hosts": hosts } },
    "cat /etc/hosts",
  ).text;
}
export function fetchIssue(address: string | undefined, bypass = false) {
  const issue =
    address && Object.hasOwn(issues, address)
      ? issues[address as keyof typeof issues]
      : undefined;
  if (!issue)
    return { text: "TCP :80 · нет соединения с учебной службой", issue };
  return {
    issue,
    text: `TCP ${address}:80 · соединение установлено
GET ${route} HTTP/1.1
Host: ${service}${bypass ? "\nCache-Control: no-cache" : ""}

HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: no-store
X-Edition: ${issue.number}
X-Published: ${issue.time}

${JSON.stringify(issue, null, 2)}`,
  };
}

export function inspectRecords(hosts: string) {
  const lines = hosts
    .split("\n")
    .map((line) => line.split("#")[0].trim())
    .filter(Boolean);
  return (
    lines.length === 3 &&
    otherHosts.split("\n").every((expected) => {
      const [address, name] = expected.split(" ");
      return (
        lines.some((line) => line.split(/\s+/).join(" ") === expected) &&
        resolveLocalName(hosts, name, dns) === address
      );
    })
  );
}
export function verifyPanels(hosts: string) {
  return (
    inspectRecords(hosts) &&
    fetchIssue(panelAddress("north", hosts)).issue?.number === 218 &&
    fetchIssue(panelAddress("east", hosts)).issue?.number === 218
  );
}
