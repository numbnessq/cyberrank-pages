import { lessons, tracks, type Track } from "./course";
import { directions } from "./directions";
export type Topic = {
  id: string;
  title: string;
  track: Track;
  parent: string;
  lesson?: (typeof lessons)[number];
};
const planned: Record<Track, [string, string, string?][]> = {
  NET: [
    ["ip", "Адреса IPv4"],
    ["cidr", "IPv4 и границы подсети", "ip"],
    ["routes", "Маршрутизация", "cidr"],
    ["records", "Записи DNS", "dns"],
  ],
  SYS: [
    ["linux", "Файлы и каталоги"],
    ["rights", "Права доступа Linux", "linux"],
    ["groups", "Пользователи и группы"],
    ["services", "Системные службы", "groups"],
    ["process", "Процессы Linux", "linux"],
  ],
  WEB: [
    ["headers", "Заголовки HTTP", "http"],
    ["cookies", "Cookies и границы сессии", "headers"],
    ["auth", "Аутентификация"],
    ["access", "Авторизация", "auth"],
  ],
  OFF: [
    ["scope", "Границы пентеста"],
    ["assets", "Инвентаризация активов", "scope"],
    ["severity", "Оценка критичности", "assets"],
    ["evidence", "Сбор свидетельств", "scope"],
    ["report", "Отчёт о проверке", "evidence"],
  ],
  DEF: [
    ["logs", "Как читать журнал событий"],
    ["events", "Корреляция событий", "logs"],
    ["incident", "Разбор инцидента", "events"],
    ["backup", "Резервные копии"],
    ["restore", "Восстановление", "backup"],
  ],
  DEV: [
    ["formats", "Форматы данных"],
    ["json", "Чтение структурированных данных", "formats"],
    ["schema", "Проверка схемы", "json"],
    ["git", "Основы Git"],
    ["review", "Ревью изменений", "git"],
  ],
};
export const createTopics = (catalog = lessons): Topic[] =>
  directions.flatMap((track) => [
    ...catalog
      .filter((l) => l.track === track)
      .map((l) => ({
        id: l.id,
        title: l.title,
        track,
        parent: l.requires || track,
        lesson: l,
      })),
    ...planned[track]
      .filter(([id]) => !catalog.some((l) => l.id === id))
      .map(([id, title, parent]) => ({
        id,
        title,
        track,
        parent: parent || track,
      })),
  ]);
export function title(id: string, topics: Topic[]) {
  return (
    topics.find((n) => n.id === id)?.title || tracks[id as Track] || "CyberRank"
  );
}
export function layout(filter: string, topics: Topic[]) {
  const points = new Map<string, { x: number; y: number }>();
  if (!filter) points.set("root", { x: 0, y: 0 });
  directions
    .filter((t) => !filter || t === filter)
    .forEach((t) => {
      const angle = (directions.indexOf(t) * Math.PI) / 3 - Math.PI / 2;
      const polar = (r: number, a: number) => ({
        x: r * Math.cos(a) * 1.13,
        y: r * Math.sin(a) * 0.76,
      });
      points.set(t, filter ? { x: 0, y: 0 } : polar(218, angle));
      const branch = topics.filter((n) => n.track === t);
      const depth = (n: Topic): number => {
        const parent = branch.find((k) => k.id === n.parent);
        return parent ? depth(parent) + 1 : 1;
      };
      for (const n of branch) {
        const d = depth(n),
          peers = branch.filter((k) => depth(k) === d),
          i = peers.indexOf(n);
        points.set(
          n.id,
          filter
            ? { x: d * 220, y: (i - (peers.length - 1) / 2) * 120 }
            : polar(320 + d * 85, angle + (i - (peers.length - 1) / 2) * 0.21),
        );
      }
    });
  return points;
}
