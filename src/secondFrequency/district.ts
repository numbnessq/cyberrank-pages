export type Point = { x: number; y: number };
export const bounds = { width: 1240, height: 760 };
export const locations = {
  north: { name: "Северное табло", x: 190, y: 313 },
  guest: { name: "Женщина с переноской", x: 288, y: 381 },
  east: { name: "Восточное табло", x: 1050, y: 310 },
  booth: { name: "Служебная будка", x: 193, y: 552 },
  kiosk: { name: "Киоск с чаем", x: 489, y: 418 },
  clock: { name: "Зелёные часы", x: 675, y: 508 },
  guard: { name: "Дежурная по станции", x: 1005, y: 438 },
  arch: { name: "Двор с аркой", x: 419, y: 654 },
  clinic: { name: "Ветклиника", x: 1005, y: 619 },
} as const;
export type Place = keyof typeof locations;
export const startPoint = { x: 142, y: 381 };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const nearRadius = 64;
export const walkingSpeed = 47;

const obstacles = [
  { x: 119, y: 462, w: 156, h: 62 },
  { x: 432, y: 345, w: 109, h: 49 },
  { x: 918, y: 500, w: 194, h: 87 },
  { x: 340, y: 566, w: 129, h: 53 },
];
export const walkable = ({ x, y }: Point) =>
  x >= 36 &&
  x <= bounds.width - 36 &&
  y >= 275 &&
  y <= bounds.height - 28 &&
  !obstacles.some(
    (rect) =>
      x > rect.x && x < rect.x + rect.w && y > rect.y && y < rect.y + rect.h,
  );

export function pathTo(from: Point, to: Point): Point[] {
  if (!walkable(to)) return [];
  const visible = (a: Point, b: Point) => {
    const steps = Math.ceil(distance(a, b) / 8);
    return Array.from({ length: steps }, (_, i) => (i + 1) / steps).every((t) =>
      walkable({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }),
    );
  };
  if (visible(from, to)) return [to];
  const nodes = [
    from,
    to,
    ...obstacles.flatMap(({ x, y, w, h }) => [
      { x: x - 10, y: y - 10 },
      { x: x + w + 10, y: y - 10 },
      { x: x - 10, y: y + h + 10 },
      { x: x + w + 10, y: y + h + 10 },
    ]),
  ];
  const costs = nodes.map((_, i) => (i === 0 ? 0 : Infinity));
  const previous = nodes.map(() => -1);
  const pending = new Set(nodes.keys());
  while (pending.size) {
    const index = [...pending].reduce((best, i) =>
      costs[i] < costs[best] ? i : best,
    );
    if (!Number.isFinite(costs[index])) break;
    if (index === 1) {
      const result = [];
      for (let i = 1; i > 0; i = previous[i]) result.unshift(nodes[i]);
      return result;
    }
    pending.delete(index);
    for (const i of pending) {
      const cost = costs[index] + distance(nodes[index], nodes[i]);
      if (cost < costs[i] && visible(nodes[index], nodes[i])) {
        costs[i] = cost;
        previous[i] = index;
      }
    }
  }
  return [];
}
