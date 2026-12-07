import {
  buildings,
  furniture,
  interiorExits,
  locations,
  project,
  roomBounds,
  type Footprint,
  type Point,
  type Room,
} from "./district";
import { actorDepth, solidDepth, spriteOverlaps, type Solid } from "./depth";

type Ink = CanvasRenderingContext2D;
type Atlas = {
  ground: HTMLImageElement;
  people: HTMLImageElement;
  props: HTMLImageElement;
};
const assetRoot = import.meta.env.BASE_URL + "severin/";
let requested: Promise<Atlas> | undefined;
export function loadAtlas() {
  requested ??= Promise.all(
    ["ground", "people", "props"].map(async (name) => {
      const source = new Image();
      source.src = assetRoot + name + ".png";
      await source.decode();
      return source;
    }),
  )
    .then(([ground, people, props]) => ({ ground, people, props }))
    .catch((error: unknown) => {
      requested = undefined;
      throw error;
    });
  return requested;
}
export function portrait(row: number) {
  return {
    backgroundImage: `url(${assetRoot}people.png)`,
    backgroundPosition: `-0px -${row * 48}px`,
  };
}
export function homeland(index: number) {
  return {
    backgroundImage: `url(${assetRoot}origins.png)`,
    backgroundSize: "500% 100%",
    backgroundPosition: `${index * 25}% 0`,
  };
}
function rect(
  g: Ink,
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function polygon(g: Ink, ink: string, points: Point[]) {
  g.beginPath();
  points.forEach(({ x, y }, i) =>
    i
      ? g.lineTo(Math.round(x), Math.round(y))
      : g.moveTo(Math.round(x), Math.round(y)),
  );
  g.closePath();
  g.fillStyle = ink;
  g.fill();
}
function point(x: number, y: number, z = 0): Point {
  const p = project({ x, y });
  return { x: p.x, y: p.y - z };
}
function groundQuad(g: Ink, color: string, f: Footprint, h = 0) {
  polygon(g, color, [
    point(f.x, f.y, h),
    point(f.x + f.w, f.y, h),
    point(f.x + f.w, f.y + f.d, h),
    point(f.x, f.y + f.d, h),
  ]);
}
const seed = (x: number, y: number) =>
  (Math.imul(x + 187, 1245637) ^ Math.imul(y + 129, 17412)) >>> 0;
function text(
  g: Ink,
  value: string,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  g.font = `bold ${size}px monospace`;
  g.textAlign = "center";
  g.fillStyle = color;
  g.fillText(value, Math.round(x), Math.round(y));
}
function wall(
  g: Ink,
  x: number,
  y: number,
  axis: "x" | "y",
  run: number,
  h: number,
  ink: string,
  draw: (w: number) => void,
  bottom = 0,
) {
  const p = point(x, y, bottom + h);
  g.save();
  g.transform(axis === "x" ? 1 : -1, 0.5, 0, 1, p.x, p.y);
  rect(g, ink, 0, 0, run * 32, h);
  draw(run * 32);
  g.restore();
}
function bricks(g: Ink, w: number, h: number, kind: string) {
  for (let y = 0; y < h; y += 7) {
    rect(g, "#24263249", 0, y, w, 1);
    for (let x = y % 14 ? 0 : 10; x < w; x += 20) {
      rect(g, "#251d291f", x, y, 1, 7);
      rect(g, kind, x + 1, y + 1, Math.min(w - x - 1, 13), 1);
    }
  }
}
function windowOn(
  g: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  glazing: string,
) {
  rect(g, "#252630", x - 3, y - 3, w + 6, h + 7);
  rect(g, glazing, x, y, w, h);
  rect(g, "#fff4d75a", x + 2, y + 2, w - 4, 2);
  polygon(g, "#f8eaca45", [
    { x: x + w * 0.8, y },
    { x: x + w * 0.33, y: y + h },
    { x: x + w * 0.16, y: y + h },
    { x: x + w * 0.62, y },
  ]);
  rect(g, "#54464e", x + w / 2, y, 2, h);
  rect(g, "#6e6973", x - 4, y + h + 2, w + 8, 3);
}
function doorOn(g: Ink, x: number, bottom: number, width = 19, glass = false) {
  rect(g, "#242634", x - 3, bottom - 41, width + 6, 42);
  rect(g, glass ? "#55787b" : "#56565d", x, bottom - 39, width, 39);
  rect(g, glass ? "#c9dac4" : "#67656b", x + 2, bottom - 36, width - 4, 23);
  rect(g, "#3e414a", x + width - 4, bottom - 18, 2, 7);
  rect(g, "#87818a", x - 4, bottom - 1, width + 8, 3);
}
function dachshund(g: Ink, x: number, y: number) {
  for (const [dx, dy, w, h] of [
    [0, 0, 25, 5],
    [23, -4, 9, 7],
    [30, -2, 7, 3],
    [5, 4, 3, 6],
    [23, 4, 3, 6],
    [-5, -4, 3, 6],
    [-3, -2, 4, 4],
  ]) {
    rect(g, "#ed6a70", x + dx, y + dy, w, h);
    rect(g, "#ffc39e", x + dx, y + dy, w, 1);
  }
}
type Building = keyof typeof buildings;
const material: Record<Building, [number, string, string, string]> = {
  north: [64, "#536980", "#414e69", "#4e586c"],
  east: [69, "#5a666e", "#444d5d", "#555966"],
  kiosk: [48, "#654b4f", "#423543", "#71514f"],
  office: [57, "#645f65", "#444550", "#525561"],
  archWest: [69, "#5f4b51", "#433845", "#575366"],
  archEast: [69, "#6f5557", "#493d4b", "#6b5360"],
  apartments: [142, "#62555e", "#4f4857", "#68616e"],
  clinic: [74, "#81595b", "#61434e", "#554e61"],
  garage: [46, "#50454f", "#3c3444", "#555564"],
};
function building(g: Ink, key: Building) {
  const f = buildings[key];
  const [h, base, side, roof] = material[key];
  function face(w: number) {
    if (key === "north" || key === "east" || key === "garage") {
      for (let x = 0; x < w; x += 6) rect(g, "#9da6b134", x, 0, 1, h);
    } else {
      bricks(g, w, h, "#ab827163");
    }
    rect(g, "#31303e", 0, h - 5, w, 5);
  }
  wall(g, f.x + f.w, f.y, "y", f.d, h, side, (w) => {
    face(w);
    if (key === "kiosk") windowOn(g, 10, 18, w - 19, 19, "#e8aa63");
    if (key === "clinic") windowOn(g, 13, 28, w - 29, 30, "#bdd8c7");
    if (key === "apartments")
      for (let y = 31; y < 120; y += 30)
        windowOn(g, 25, y, 23, 17, y % 2 ? "#b9a17f" : "#596376");
  });
  wall(g, f.x, f.y + f.d, "x", f.w, h, base, (w) => {
    face(w);
    if (key === "north" || key === "east") {
      rect(g, "#252a3d", 12, 24, w - 24, h - 26);
      for (let x = 15; x < w - 13; x += 5)
        rect(
          g,
          key === "north" ? "#64788e" : "#d6b897",
          x,
          25,
          2,
          key === "north" ? h - 25 : 8,
        );
      rect(g, "#888596", 12, h - 3, w - 24, 3);
      if (key === "north")
        for (let y = 28; y < h - 5; y += 11)
          rect(g, "#35475d", 13, y, w - 26, 1);
    }
    if (key === "kiosk") {
      windowOn(g, 15, 12, w - 29, 26, "#f4b16a");
      rect(g, "#8a5a55", 4, 6, w - 8, 5);
      rect(g, "#dac09e", 25, 21, 12, 8);
      rect(g, "#44374a", 44, 32, 12, 7);
    }
    if (key === "office") {
      windowOn(g, 11, 20, 30, 22, "#8ca6a1");
      doorOn(g, 59, h);
      rect(g, "#d4c197", 96, 29, 11, 14);
      rect(g, "#87736d", 98, 32, 7, 1);
    }
    if (key === "clinic") {
      windowOn(g, 8, 27, 42, 30, "#d7dfc8");
      windowOn(g, 98, 27, 59, 30, "#d0deca");
      doorOn(g, 57, h, 22, true);
      rect(g, "#806569", 53, h + 1, 29, 3);
      dachshund(g, 57, 15);
    }
    if (key === "archWest" || key === "archEast") {
      for (let row = 8; row < h - 25; row += 26)
        windowOn(g, 18, row, w - 36, 15, row === 8 ? "#827282" : "#bbaa82");
      rect(g, "#ded2ad", 10, h - 24, 7, 11);
    }
    if (key === "apartments") {
      for (let row = 15; row < h - 17; row += 24)
        for (let x = 13; x < w - 22; x += 31)
          windowOn(g, x, row, 17, 13, seed(x, row) % 3 ? "#778184" : "#e7be86");
      doorOn(g, 47, h);
    }
    if (key === "garage")
      for (let x = 13; x < w - 22; x += 35) {
        rect(g, "#363a4a", x, 15, 27, 30);
        for (let y = 18; y < 44; y += 4) rect(g, "#605967", x, y, 27, 1);
      }
  });
  groundQuad(g, roof, f, h + 1);
  groundQuad(
    g,
    "#797a87",
    { ...f, x: f.x + 0.07, y: f.y + 0.08, w: f.w - 0.16, d: 0.1 },
    h + 3,
  );
  groundQuad(
    g,
    "#323344",
    { ...f, x: f.x + 0.29, y: f.y + 0.24, w: f.w - 0.58, d: f.d - 0.48 },
    h + 2,
  );
  for (let t = 0.42; t < f.d - 0.2; t += 0.42)
    groundQuad(
      g,
      "#5e607466",
      { x: f.x + 0.31, y: f.y + t, w: f.w - 0.63, d: 0.03 },
      h + 3,
    );
  if (key === "apartments" || key === "clinic") {
    const vent = { x: f.x + 1.25, y: f.y + 1.1, w: 0.85, d: 0.6 };
    wall(
      g,
      vent.x,
      vent.y + vent.d,
      "x",
      vent.w,
      13,
      "#5a5667",
      () => {},
      h + 2,
    );
    groundQuad(g, "#858290", vent, h + 15);
  }
}
function glow(g: Ink, p: Point, r: number, color: string, squash = 0.43) {
  g.save();
  g.translate(p.x, p.y);
  g.scale(1, squash);
  for (let i = 5; i > 0; i--) {
    g.globalAlpha = 0.022 + i * 0.015;
    g.beginPath();
    g.ellipse(
      0,
      0,
      Math.round((r * i) / 5),
      Math.round((r * i) / 5),
      0,
      0,
      Math.PI * 2,
    );
    g.fillStyle = color;
    g.fill();
  }
  g.restore();
}
function materialAt(x: number, y: number, room: Room) {
  if (room === "office") return 2;
  if (room === "reception") return x >= 7 ? 5 : 3;
  if (x >= 23 && x <= 30 && y >= 19 && y <= 22) return 3;
  if (x >= 15 && x <= 23 && y >= 17 && y <= 22) return 2;
  if (x >= 19 && x <= 24 && y >= 11 && y <= 16) return 4;
  if (
    (y >= 9 && y < 15) ||
    (x >= 23 && y < 11) ||
    (x < 10 && y >= 15 && y <= 22)
  )
    return 1;
  return 0;
}
function drawFloor(g: Ink, atlas: Atlas, room: Room) {
  const b = roomBounds[room];
  for (let x = Math.floor(b.x); x < b.x + b.w; x++)
    for (let y = Math.floor(b.y); y < b.y + b.d; y++) {
      const p = point(x, y);
      const tile = materialAt(x, y, room);
      g.drawImage(atlas.ground, tile * 64, 0, 64, 32, p.x - 32, p.y, 64, 32);
      if (room === "street" && seed(x, y) % 13 === 0) {
        groundQuad(g, "#8f9ca774", {
          x: x + 0.11,
          y: y + 0.1,
          w: 0.62,
          d: 0.11,
        });
        groundQuad(g, "#a9b5b95e", {
          x: x + 0.45,
          y: y + 0.24,
          w: 0.28,
          d: 0.08,
        });
      }
    }
  if (room === "street") {
    for (const [x, y, r, c] of [
      [7.7, 13.7, 105, "#4f89e2"],
      [13.8, 14.4, 116, "#ffab60"],
      [26.2, 21.5, 104, "#e58479"],
      [27.6, 21.3, 96, "#b8e4c4"],
      [27, 8, 104, "#e9b880"],
    ] as const) {
      glow(g, point(x, y), r, c);
      const p = point(x, y);
      for (let i = 0; i < 34; i++) {
        const salt = seed(i, i + 7);
        const dx = (salt % 101) - 50,
          dy = ((salt >>> 8) % 47) - 18;
        rect(g, i % 3 ? "#dce4e52c" : c, p.x + dx, p.y + dy, 2 + (salt % 9), 1);
      }
    }
    // Cable conduit from the north enclosure to the cabinet.
    const wire = [
      point(6.6, 13.05),
      point(5.1, 13.05),
      point(5.1, 18.55),
      point(5.25, 18.55),
    ];
    g.strokeStyle = "#81838d";
    g.lineWidth = 2;
    g.beginPath();
    wire.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.stroke();
    for (let i = 0; i < 9; i++)
      groundQuad(g, "#b1afb889", {
        x: 24.1 + i * 0.58,
        y: 8.6,
        w: 0.29,
        d: 0.43,
      });
  }
}
function furnishing(g: Ink, f: Footprint, h: number, color: string) {
  wall(g, f.x + f.w, f.y, "y", f.d, h, "#514653", () => {});
  wall(g, f.x, f.y + f.d, "x", f.w, h, "#635059", (w) => {
    for (let x = 12; x < w - 5; x += 22) rect(g, "#322d3b", x, 7, 8, 2);
  });
  groundQuad(g, color, f, h);
}
function prop(g: Ink, a: Atlas, index: number, p: Point) {
  const q = project(p);
  g.drawImage(a.props, index * 64, 0, 64, 48, q.x - 32, q.y - 37, 64, 48);
}
function city(g: Ink, w: number, h: number, offset: number, morning = false) {
  rect(g, morning ? "#627b92" : "#1b2439", 0, 0, w, h);
  for (let y = 0; y < h; y += 14)
    rect(g, `rgba(119,111,137,${Math.max(0, 0.15 - y / 2800)})`, 0, y, w, 14);
  for (let i = -2; i < w / 23 + 4; i++) {
    const j = i + Math.floor(offset / 160);
    const x = i * 26 - ((offset * 0.16) % 26);
    const k = seed(j, 10);
    const top = 30 + (k % 109);
    rect(
      g,
      morning ? (j % 2 ? "#526577" : "#616d7f") : j % 2 ? "#303950" : "#354057",
      x,
      top,
      21,
      195 - top,
    );
    for (let y = top + 7; y < 184; y += 9)
      for (let p = 3; p < 18; p += 6) {
        if (seed(p + j, y) % 3 === 0)
          rect(g, (p + y) % 4 ? "#807878" : "#c29977", x + p, y, 2, 2);
      }
  }
}
function trainTrack(g: Ink, t: number) {
  const x = 2,
    y = 8.05,
    length = 33;
  for (let i = 0; i < length; i += 2.9) {
    const f = { x: x + i + 0.1, y: y + 0.22, w: 0.32, d: 0.34 };
    wall(g, f.x, f.y + f.d, "x", f.w, 65, "#575d6b", () => {});
    wall(g, f.x + f.w, f.y, "y", f.d, 65, "#3c465c", () => {});
  }
  const rail = { x, y, w: length, d: 1.04 };
  groundQuad(g, "#4c4e60", rail, 65);
  wall(
    g,
    x,
    y + 1.04,
    "x",
    length,
    10,
    "#6a6878",
    (w) => rect(g, "#343b52", 0, 6, w, 2),
    55,
  );
  for (const d of [0.27, 0.78])
    groundQuad(g, "#aca4aa", { x, y: y + d, w: length, d: 0.055 }, 66);
  for (let i = 0; i < 7; i++) {
    const shift = ((t / 570) % 45) - 4 + i * 1.72;
    if (shift < 2 || shift > 33.2) continue;
    const f = { x: shift, y: y + 0.12, w: 1.61, d: 0.78 };
    wall(
      g,
      f.x,
      f.y + f.d,
      "x",
      f.w,
      23,
      "#6b8190",
      (w) => {
        rect(g, "#823f50", 0, 18, w, 3);
        for (let b = 5; b < w - 5; b += 11) rect(g, "#ead1a0", b, 6, 6, 7);
      },
      66,
    );
    groundQuad(g, "#a6a4ad", f, 89);
  }
}
export type Actor = {
  point: Point;
  row: number;
  direction: number;
  frame: number;
  seated?: boolean;
};
type Item = { key: number; draw: (g: Ink) => void; solid?: Solid };
type Scene = {
  floor: HTMLCanvasElement;
  origin: Point;
  items: Item[];
  solids: Solid[];
};
const scenes = new Map<Room, Scene>();
export function makeScene(room: Room, a: Atlas) {
  const hit = scenes.get(room);
  if (hit) return hit;
  const b = roomBounds[room];
  const origin = point(b.x, b.y + b.d + 2, 0);
  origin.y = point(b.x - 2, b.y - 2).y;
  const floor = document.createElement("canvas");
  floor.width = (b.d + b.w + 5) * 32;
  floor.height = (b.d + b.w + 5) * 16;
  const g = floor.getContext("2d");
  if (g) {
    g.translate(-origin.x, -origin.y);
    drawFloor(g, a, room);
    if (room !== "street") interiorExit(g, room);
  }
  const items: Item[] = [];
  if (room === "street")
    (Object.keys(buildings) as Building[]).forEach((key) => {
      const f = buildings[key];
      const height = material[key][0];
      const sprite = document.createElement("canvas");
      sprite.width = Math.ceil(32 * (f.w + f.d) + 16);
      sprite.height = Math.ceil(16 * (f.w + f.d) + material[key][0] + 24);
      const at = point(f.x, f.y + f.d);
      at.x -= 8;
      at.y = point(f.x, f.y, material[key][0] + 18).y;
      const ink = sprite.getContext("2d");
      if (ink) {
        ink.translate(-at.x, -at.y);
        building(ink, key);
      }
      items.push({
        key: solidDepth(f),
        solid: { ...f, height },
        draw: (g) => g.drawImage(sprite, at.x, at.y),
      });
    });
  if (room === "street") {
    const assets: [number, Point][] = [
      [0, { x: 10.45, y: 14.25 }],
      [0, { x: 25, y: 21.9 }],
      [1, locations.clock],
      [2, { x: 11.2, y: 10.7 }],
      [2, { x: 23.2, y: 21.3 }],
      [3, { x: 24.4, y: 21.6 }],
    ];
    assets.forEach(([i, p]) =>
      items.push({ key: p.x + p.y, draw: (g) => prop(g, a, i, p) }),
    );
  } else {
    const list =
      room === "office"
        ? ([
            ["desk", 34, "#766477"],
            ["cabinet", 62, "#728386"],
          ] as const)
        : room === "dispatch"
          ? ([
              ["postTable", 35, "#537368"],
              ["cabinetPost", 48, "#767e73"],
            ] as const)
          : ([
              ["exam", 30, "#6c8382"],
              ["partitionTop", 57, "#a0a9a0"],
              ["partitionBottom", 45, "#818d8d"],
              ["counter", 35, "#87948c"],
              ["bench", 15, "#896e6e"],
              ["table", 27, "#967d76"],
            ] as const);
    list.forEach(([key, h, color]) => {
      const f = furniture[key];
      items.push({
        key: solidDepth(f),
        solid: { ...f, height: h },
        draw: (g) => {
          furnishing(g, f, h, color);
          const p = point(f.x + f.w * 0.56, f.y + f.d * 0.62, h);
          if (key === "desk") {
            rect(g, "#222839", p.x - 8, p.y - 21, 22, 17);
            rect(g, "#769f9b", p.x - 6, p.y - 19, 17, 12);
            rect(g, "#c0d0b1", p.x - 4, p.y - 16, 9, 1);
          }
          if (key === "postTable") {
            glow(g, { x: p.x, y: p.y - 2 }, 40, "#9db46a");
            rect(g, "#366450", p.x - 18, p.y - 21, 31, 9);
            rect(g, "#a1bf71", p.x - 18, p.y - 13, 31, 2);
            rect(g, "#385f52", p.x - 3, p.y - 12, 3, 14);
            rect(g, "#eadccd", p.x + 14, p.y, 16, 8);
            rect(g, "#b7bda0", p.x - 23, p.y - 2, 11, 6);
          }
          if (key === "table") {
            rect(g, "#e0c7ae", p.x, p.y - 6, 5, 7);
            rect(g, "#626568", p.x + 10, p.y - 10, 9, 12);
          }
          if (key === "bench") prop(g, a, 3, { x: f.x + 1.25, y: f.y + 2.9 });
        },
      });
    });
  }
  const scene = {
    floor,
    origin,
    items,
    solids: items.flatMap((item) => (item.solid ? [item.solid] : [])),
  };
  scenes.set(room, scene);
  return scene;
}
function interiorExit(g: Ink, room: Exclude<Room, "street">) {
  const { x, y } = locations[interiorExits[room]];
  const threshold = roomBounds[room].y + roomBounds[room].d;
  groundQuad(g, "#3d635d", {
    x: x - 0.57,
    y: y - 0.5,
    w: 1.14,
    d: threshold - y + 0.47,
  });
  groundQuad(g, "#85b8a0", {
    x: x - 0.57,
    y: threshold - 0.14,
    w: 1.14,
    d: 0.09,
  });
  wall(g, x - 0.56, threshold, "x", 1.12, 46, "#537d70", (w) => {
    rect(g, "#202b37", 3, 5, w - 6, 39);
    rect(g, "#6a9883", 5, 6, 8, 39);
    rect(g, "#c0dbb3", 9, 27, 2, 4);
    rect(g, "#98d2ae", 0, 0, w, 2);
  });
  const sign = point(x, threshold, 55);
  rect(g, "#244d48", sign.x - 24, sign.y - 9, 48, 13);
  text(g, "ВЫХОД", sign.x, sign.y + 1, 8, "#d5f5c5");
}
function backWalls(g: Ink, room: Room) {
  const b = roomBounds[room],
    h = 59;
  wall(
    g,
    b.x,
    b.y - 0.07,
    "x",
    b.w,
    h,
    room === "office" ? "#646573" : "#839692",
    (w) => {
      rect(g, "#c9c9b7", 0, 12, w, 2);
      rect(g, "#45445a", 0, h - 5, w, 5);
      windowOn(g, 18, 14, 39, 26, room === "office" ? "#627e92" : "#d4ddbf");
      if (room === "reception") windowOn(g, w - 100, 14, 58, 27, "#c8d3c4");
    },
  );
  wall(
    g,
    b.x - 0.07,
    b.y,
    "y",
    b.d,
    52,
    room === "office" ? "#4d5264" : "#637b7c",
    (w) => {
      rect(g, "#b1bbac", 0, 25, w, 2);
    },
  );
}
function board(g: Ink, place: "north" | "east", issue: number | undefined) {
  const f = buildings[place],
    p = point(f.x + f.w * 0.5, f.y + f.d + 0.06, 46);
  if (place === "north") {
    glow(g, { x: p.x, y: p.y - 36 }, 45, "#548df5", 0.92);
    text(g, "8", p.x, p.y - 12, 32, "#b3d2ff");
    text(g, "ВОСЬМОЕ КОЛЬЦО", p.x, p.y - 3, 6, "#cedbfb");
  } else {
    text(g, "ВОСТОК", p.x, p.y - 9, 11, "#efc998");
  }
  rect(g, "#232436", p.x - 37, p.y, 74, 13);
  rect(g, "#626473", p.x - 37, p.y, 74, 1);
  text(
    g,
    issue ? `ВЫПУСК ${issue}` : "НЕТ СВЯЗИ",
    p.x,
    p.y + 10,
    8,
    issue === 214 ? "#f5cb91" : "#c8edbf",
  );
}
function archTop(g: Ink, player: Point) {
  const arch = { x: 15.8, y: 17.5, w: 2.7, d: 1.85 };
  g.save();
  if (
    player.x >= 15.4 &&
    player.x <= 19.05 &&
    player.y >= 16.7 &&
    player.y < 20.1
  )
    g.globalAlpha = 0.53;
  wall(
    g,
    arch.x + arch.w,
    arch.y,
    "y",
    arch.d,
    23,
    "#544653",
    (w) => bricks(g, w, 23, "#9d7165"),
    42,
  );
  wall(
    g,
    arch.x,
    arch.y + arch.d,
    "x",
    arch.w,
    23,
    "#704f59",
    (w) => bricks(g, w, 23, "#ba8370"),
    42,
  );
  groundQuad(g, "#625569", arch, 65);
  g.restore();
}
export type Frame = {
  room: Room;
  camera: Point;
  width: number;
  height: number;
  time: number;
  edition?: number;
  actors: Actor[];
  player: Point;
  gateHeld: boolean;
  title?: boolean;
  arrival?: number;
  morning?: boolean;
};
export function paint(g: Ink, a: Atlas, f: Frame) {
  const { room, camera, width, height, time, actors, player } = f;
  if (room === "street") city(g, width, height, camera.x, f.morning);
  else rect(g, "#24283a", 0, 0, width, height);
  g.save();
  g.translate(
    Math.round(width / 2 - camera.x),
    Math.round(height * 0.57 - camera.y),
  );
  const { floor, origin, items, solids } = makeScene(room, a);
  g.drawImage(floor, Math.round(origin.x), Math.round(origin.y));
  if (room === "street") {
    trainTrack(g, time);
    const train = (time / 570) % 45;
    if (train > 7 && train < 18)
      glow(g, point(train + 2, 12.15), 105, "#cbb789");
  } else backWalls(g, room);
  if (f.arrival !== undefined && f.arrival < 1) {
    const p = project(player);
    g.save();
    g.globalAlpha = 1 - f.arrival;
    g.strokeStyle = "#ffeba6";
    g.beginPath();
    g.ellipse(p.x, p.y - 2, 14, 6, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  const playerDepth = actorDepth(player, solids);
  const moving: Item[] = actors.map((actor) => {
    return {
      key: actor.row === 0 ? playerDepth : actorDepth(actor.point, solids),
      draw: (g) => {
        const p = project(actor.point);
        g.drawImage(
          a.people,
          (actor.direction * 4 + actor.frame) * 32,
          actor.row * 48,
          32,
          48,
          Math.round(p.x - 16),
          Math.round(p.y - (actor.seated ? 33 : 44)),
          32,
          actor.seated ? 37 : 48,
        );
        if (actor.row === 7 && f.morning) {
          const sweep = Math.round(Math.sin(time / 420) * 7);
          polygon(g, "#ad9a79", [
            { x: p.x + 9, y: p.y - 20 },
            { x: p.x + 10, y: p.y - 20 },
            { x: p.x + 15 + sweep, y: p.y },
            { x: p.x + 13 + sweep, y: p.y },
          ]);
          rect(g, "#d1b497", p.x + 10 + sweep, p.y - 2, 9, 3);
        }
        if (actor.row === 0 && f.arrival !== undefined && f.arrival < 0.73) {
          const y = p.y - 26 + Math.round(f.arrival * 11);
          rect(g, "#25324a", p.x + 7, y, 4, 7);
          rect(g, "#bddaff", p.x + 8, y + 1, 2, 4);
        }
      },
    };
  });
  if (room === "street") {
    moving.push({ key: 38, draw: (g) => archTop(g, player) });
    if (f.morning) {
      const door = locations.postDoor;
      moving.push({
        key: door.x + door.y,
        draw: (g) => {
          for (let i = 0; i < 6; i++)
            groundQuad(
              g,
              i % 2 ? "#8898a0" : "#5f737d",
              {
                x: door.x - 0.56,
                y: door.y + 0.16 + i * 0.18,
                w: 1.04,
                d: 0.24,
              },
              16 - i * 2.5,
            );
          const p = point(door.x, door.y, 27);
          rect(g, "#46685b", p.x - 30, p.y - 10, 60, 14);
          text(g, "ПОСТ ↑", p.x, p.y, 8, "#e1e9c5");
        },
      });
    }
    for (const [x, y, label] of [
      [12.2, 15.6, "Восточный вход →"],
      [7.2, 20.1, "Служебная дверь"],
    ] as const) {
      const p = point(x, y);
      moving.push({
        key: x + y,
        draw: (g) => {
          rect(g, "#6a7685", p.x - 1, p.y - 21, 2, 21);
          rect(g, "#273b50", p.x - 37, p.y - 36, 74, 15);
          rect(g, "#7b9dae", p.x - 37, p.y - 36, 74, 1);
          text(g, label, p.x, p.y - 26, 7, "#f5f0d7");
        },
      });
    }

    moving.push({ key: 27.5, draw: (g) => board(g, "north", f.edition) });
    moving.push({ key: 37.5, draw: (g) => board(g, "east", 218) });
    const p = point(13.45, 13.63, 39);
    moving.push({
      key: 30,
      draw: (g) => {
        rect(g, "#412d3b", p.x - 21, p.y - 13, 42, 15);
        text(
          g,
          "ЧАЙ",
          p.x,
          p.y - 2,
          10,
          Math.floor(time / 750) % 7 === 2 ? "#b0795c" : "#ffe1a0",
        );
      },
    });
  } else if (room === "reception" && !f.gateHeld) {
    moving.push({
      key: 12.45,
      draw: (g) => {
        wall(g, 6.65, 4.76, "y", 1.82, 37, "#667e8090", (w) => {
          rect(g, "#b4c1b6", w - 8, 22, 4, 2);
        });
      },
    });
  }
  for (const item of [...items, ...moving].sort((a, b) => a.key - b.key)) {
    if (
      !f.title &&
      item.solid &&
      item.key > playerDepth &&
      spriteOverlaps(player, item.solid)
    ) {
      g.save();
      g.globalAlpha = 0.38;
      item.draw(g);
      g.restore();
    } else item.draw(g);
  }
  g.restore();
  if (f.morning && room === "street") rect(g, "#bad2bb2b", 0, 0, width, height);
}
