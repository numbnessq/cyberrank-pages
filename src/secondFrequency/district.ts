export type Point = { x: number; y: number };
export type Room = "street" | "office" | "reception" | "dispatch";
type Fixture = {
  room: Room;
  name: string;
  prompt: string;
  x: number;
  y: number;
};
export const locations = {
  north: {
    room: "street",
    name: "Северное табло",
    prompt: "Прочитать табло",
    x: 7.7,
    y: 13.7,
  },
  guest: {
    room: "street",
    name: "Женщина с переноской",
    prompt: "Заговорить с женщиной",
    x: 9,
    y: 15.1,
  },
  kiosk: {
    room: "street",
    name: "Киоск с чаем",
    prompt: "Поговорить у киоска",
    x: 13.9,
    y: 14.15,
  },
  arch: {
    room: "street",
    name: "Двор с аркой",
    prompt: "Осмотреть арку",
    x: 16.9,
    y: 18.4,
  },
  clock: {
    room: "street",
    name: "Зелёные часы",
    prompt: "Сверить часы",
    x: 21,
    y: 14,
  },
  east: {
    room: "street",
    name: "Восточное табло",
    prompt: "Прочитать табло",
    x: 26.65,
    y: 7.8,
  },
  guard: {
    room: "street",
    name: "Дежурная по станции",
    prompt: "Поговорить с дежурной",
    x: 25.65,
    y: 10.3,
  },
  morningFriend: {
    room: "street",
    name: "Лёха с чаем",
    prompt: "Поговорить с Лёхой",
    x: 25.04,
    y: 21.48,
  },
  postDoor: {
    room: "street",
    name: "Лестница на диспетчерский пост",
    prompt: "Подняться на пост",
    x: 10.85,
    y: 9.55,
  },
  postDesk: {
    room: "dispatch",
    name: "Стол реконструкции",
    prompt: "Разложить свидетельства",
    x: 4.2,
    y: 4.5,
  },
  postExit: {
    room: "dispatch",
    name: "Выход с поста",
    prompt: "Выйти на улицу",
    x: 5.2,
    y: 7.6,
  },
  boothDoor: {
    room: "street",
    name: "Дверь служебной будки",
    prompt: "Открыть дверь будки",
    x: 7.35,
    y: 20.25,
  },
  clinicDoor: {
    room: "street",
    name: "Дверь ветклиники",
    prompt: "Открыть дверь клиники",
    x: 26.25,
    y: 21.32,
  },
  booth: {
    room: "office",
    name: "Служебная будка",
    prompt: "Открыть диагностику",
    x: 4.2,
    y: 3.9,
  },
  officeExit: {
    room: "office",
    name: "Выход из будки",
    prompt: "Выйти на улицу",
    x: 5.2,
    y: 6.7,
  },
  clinic: {
    room: "reception",
    name: "Лёха",
    prompt: "Поговорить с Лёхой",
    x: 4.95,
    y: 5.8,
  },
  swing: {
    room: "reception",
    name: "Внутренняя дверь клиники",
    prompt: "Придержать дверь",
    x: 6.2,
    y: 5.7,
  },
  kitchen: {
    room: "reception",
    name: "Кухня персонала",
    prompt: "Поговорить на кухне",
    x: 9.2,
    y: 4.7,
  },
  receptionExit: {
    room: "reception",
    name: "Выход из клиники",
    prompt: "Выйти на улицу",
    x: 3.7,
    y: 7.6,
  },
} as const satisfies Record<string, Fixture>;
export type Place = keyof typeof locations;
export const startPoint: Point = { x: 7.4, y: 14.46 };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const nearRadius = 0.94;
export const walkingSpeed = 2.45;
export const doorways = {
  postDoor: { room: "dispatch", point: { x: 5.2, y: 7.24 } },
  boothDoor: { room: "office", point: { x: 5.2, y: 6.33 } },
  clinicDoor: { room: "reception", point: { x: 3.7, y: 7.23 } },
} as const;
export type Entrance = keyof typeof doorways;
export const exitDoors = {
  postExit: "postDoor",
  officeExit: "boothDoor",
  receptionExit: "clinicDoor",
} as const;
export const interiorExits = {
  dispatch: "postExit",
  office: "officeExit",
  reception: "receptionExit",
} as const;

export type Footprint = { x: number; y: number; w: number; d: number };
export const buildings = {
  north: { x: 4.3, y: 9, w: 5.5, d: 4.1 },
  east: { x: 24, y: 3, w: 5.8, d: 4.2 },
  kiosk: { x: 11.6, y: 11.2, w: 3.6, d: 2.4 },
  office: { x: 5.2, y: 16.9, w: 4, d: 3 },
  archWest: { x: 15.8, y: 14.8, w: 2.7, d: 2.7 },
  archEast: { x: 15.8, y: 19.35, w: 2.7, d: 2.8 },
  apartments: { x: 19.2, y: 15.8, w: 3.3, d: 3.8 },
  clinic: { x: 24.15, y: 16.8, w: 5.2, d: 4.2 },
  garage: { x: 10.8, y: 21.45, w: 4.5, d: 2.9 },
} satisfies Record<string, Footprint>;

export const roomBounds: Record<Room, Footprint> = {
  street: { x: 2.3, y: 2.3, w: 32.2, d: 24 },
  dispatch: { x: 1.15, y: 1.15, w: 8.6, d: 6.85 },
  office: { x: 1.15, y: 1.15, w: 6.7, d: 5.85 },
  reception: { x: 1.15, y: 1.15, w: 10.7, d: 6.85 },
};
export const furniture = {
  postTable: { x: 2.6, y: 2.1, w: 4.65, d: 1.8 },
  cabinetPost: { x: 8.2, y: 1.5, w: 1.15, d: 1.3 },
  desk: { x: 2.3, y: 2.15, w: 3.6, d: 1.23 },
  cabinet: { x: 6.4, y: 1.25, w: 1.13, d: 1.4 },
  bench: { x: 1.24, y: 2.1, w: 1.02, d: 3.8 },
  exam: { x: 3.45, y: 2.05, w: 2.2, d: 1.7 },
  partitionTop: { x: 6.6, y: 1.1, w: 0.22, d: 3.65 },
  partitionBottom: { x: 6.6, y: 6.65, w: 0.22, d: 1.35 },
  counter: { x: 8.6, y: 1.25, w: 2.95, d: 1.55 },
  table: { x: 8.7, y: 5.6, w: 2.1, d: 1.45 },
} satisfies Record<string, Footprint>;
const obstacles: Record<Room, Footprint[]> = {
  street: Object.values(buildings),
  dispatch: [furniture.postTable, furniture.cabinetPost],
  office: [furniture.desk, furniture.cabinet],
  reception: [
    furniture.bench,
    furniture.exam,
    furniture.partitionTop,
    furniture.partitionBottom,
    furniture.counter,
    furniture.table,
  ],
};

const margin = 0.12;
export function walkable(p: Point, room: Room = "street") {
  const b = roomBounds[room];
  return (
    p.x >= b.x &&
    p.x <= b.x + b.w &&
    p.y >= b.y &&
    p.y <= b.y + b.d &&
    !obstacles[room].some(
      (o) =>
        p.x > o.x - margin &&
        p.x < o.x + o.w + margin &&
        p.y > o.y - margin &&
        p.y < o.y + o.d + margin,
    )
  );
}
export function lineClear(a: Point, b: Point, room: Room) {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 0.08));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!walkable({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, room))
      return false;
  }
  return true;
}
export function pathTo(from: Point, to: Point, room: Room = "street"): Point[] {
  if (!walkable(to, room)) return [];
  if (lineClear(from, to, room)) return [to];
  const padding = 0.22;
  const nodes = [
    from,
    to,
    ...obstacles[room]
      .flatMap(({ x, y, w, d }) => [
        { x: x - padding, y: y - padding },
        { x: x + w + padding, y: y - padding },
        { x: x - padding, y: y + d + padding },
        { x: x + w + padding, y: y + d + padding },
      ])
      .filter((point) => walkable(point, room)),
  ];
  const costs = nodes.map((_, i) => (i ? Infinity : 0));
  const previous = nodes.map(() => -1);
  const open = new Set(nodes.keys());
  while (open.size) {
    const index = [...open].reduce((best, i) =>
      costs[i] < costs[best] ? i : best,
    );
    if (!Number.isFinite(costs[index])) break;
    if (index === 1) {
      const route: Point[] = [];
      for (let i = 1; i > 0; i = previous[i]) route.unshift(nodes[i]);
      return route;
    }
    open.delete(index);
    for (const i of open) {
      const cost = costs[index] + distance(nodes[index], nodes[i]);
      if (cost < costs[i] && lineClear(nodes[index], nodes[i], room)) {
        costs[i] = cost;
        previous[i] = index;
      }
    }
  }
  return [];
}

const legacyAnchors: [Point, Point][] = [
  [{ x: 142, y: 381 }, startPoint],
  [{ x: 190, y: 313 }, locations.north],
  [{ x: 288, y: 381 }, locations.guest],
  [{ x: 1050, y: 310 }, locations.east],
  [{ x: 193, y: 552 }, locations.boothDoor],
  [{ x: 489, y: 418 }, locations.kiosk],
  [{ x: 675, y: 508 }, locations.clock],
  [{ x: 1005, y: 438 }, locations.guard],
  [{ x: 419, y: 654 }, locations.arch],
  [{ x: 1005, y: 619 }, locations.clinicDoor],
];
export function migratePosition(point: Point) {
  return legacyAnchors.reduce((nearest, entry) =>
    distance(entry[0], point) < distance(nearest[0], point) ? entry : nearest,
  )[1];
}
export const project = ({ x, y }: Point) => ({
  x: (x - y) * 32,
  y: (x + y) * 16,
});
export const unproject = ({ x, y }: Point) => ({
  x: x / 64 + y / 32,
  y: y / 32 - x / 64,
});
