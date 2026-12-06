import { bounds, type Point } from "./district";

type Ink = CanvasRenderingContext2D;
function rect(
  g: Ink,
  color: string | CanvasGradient,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
function poly(g: Ink, color: string, points: number[][]) {
  g.beginPath();
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
function glow(
  g: Ink,
  color: string,
  x: number,
  y: number,
  radius: number,
  stretch = 1,
) {
  g.save();
  g.translate(x, y);
  g.scale(1, stretch);
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, color.slice(0, 7) + "00");
  rect(g, grad, -radius, -radius, radius * 2, radius * 2);
  g.restore();
}
function label(
  g: Ink,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  g.font = `700 ${size}px monospace`;
  g.textAlign = "center";
  g.fillStyle = color;
  g.fillText(text, x, y);
}
function block(
  g: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  wall: string,
  roof: string,
  side: string,
) {
  poly(g, roof, [
    [x, y],
    [x + 22, y - 18],
    [x + w + 22, y - 18],
    [x + w, y],
  ]);
  poly(g, side, [
    [x + w, y],
    [x + w + 22, y - 18],
    [x + w + 22, y + h - 18],
    [x + w, y + h],
  ]);
  rect(g, wall, x, y, w, h);
  rect(g, "#0003", x, y + h - 4, w, 4);
}
function window(
  g: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  rect(g, "#0b1722", x - 4, y - 4, w + 8, h + 8);
  rect(g, color, x, y, w, h);
  rect(g, "#322c3e", x + w * 0.5, y, 3, h);
  poly(g, "#fff2", [
    [x, y + h],
    [x + w * 0.48, y],
    [x + w * 0.64, y],
    [x + w * 0.22, y + h],
  ]);
}
function person(g: Ink, p: Point, coat: string, step = 0, umbrella = false) {
  const { x, y } = p;
  g.beginPath();
  g.ellipse(x, y + 3, 19, 7, 0, 0, Math.PI * 2);
  g.fillStyle = "#080d19a0";
  g.fill();
  rect(g, "#101724", x - 9, y - 14, 6, 14 + step);
  rect(g, "#101724", x + 3, y - 14, 6, 14 - step);
  rect(g, coat, x - 12, y - 33, 24, 20);
  rect(g, "#e7b795", x - 7, y - 42, 14, 12);
  rect(g, "#202335", x - 9, y - 44, 18, 6);
  rect(g, "#eeeeff65", x - 11, y - 31, 3, 14);
  if (umbrella) {
    poly(g, coat, [
      [x - 25, y - 37],
      [x - 19, y - 46],
      [x - 9, y - 51],
      [x + 10, y - 51],
      [x + 20, y - 45],
      [x + 26, y - 37],
    ]);
    rect(g, "#d4d7ec66", x - 12, y - 48, 23, 2);
  }
}
function station(g: Ink, x: number, north: boolean) {
  block(g, x, 220, 146, 69, "#243048", "#445370", "#1d253c");
  rect(g, "#101522", x + 33, 241, 77, 47);
  for (let i = 0; i < 8; i++)
    rect(
      g,
      north ? "#64728a" : "#c2a887",
      x + 35 + i * 10,
      north ? 244 : 240,
      3,
      north ? 44 : 6,
    );
  label(g, north ? "СЕВЕР" : "ВОСТОК", x + 74, 235, 12, "#dce4ef");
  glow(g, north ? "#2a76f177" : "#f7b76b55", x + 74, 284, 98, 0.38);
  if (north) {
    glow(g, "#226ef788", x + 72, 190, 69);
    label(g, "8", x + 72, 218, 101, "#75aefe");
  }
}

export function paintDistrict(g: Ink) {
  const sky = g.createLinearGradient(0, 0, 0, 275);
  sky.addColorStop(0, "#11192e");
  sky.addColorStop(1, "#425370");
  g.fillStyle = sky;
  g.fillRect(0, 0, bounds.width, 275);
  for (let i = 0; i < 27; i++) {
    const x = i * 48 - 14,
      h = 20 + ((i * 37) % 120);
    rect(g, i % 3 ? "#25324a" : "#38445c", x, 165 - h, 42, h);
    rect(g, "#283955", x + 4, 162 - h, 34, 4);
    if (i % 4 === 0) rect(g, "#7f809e", x + 28, 145 - h, 1, 18);
    for (let row = 0; row < (h - 6) / 12; row++) {
      for (let col = 0; col < 4; col++) {
        const color =
          (i * 17 + row * 13 + col * 7) % 11 < 3 ? "#d0a978" : "#526581";
        rect(g, color, x + 5 + col * 8, 170 - h + row * 12, 4, 3);
      }
    }
  }
  rect(g, "#222d40", 0, 250, 1240, 510);
  poly(g, "#303a4d", [
    [0, 304],
    [1240, 304],
    [1240, 713],
    [0, 756],
  ]);
  poly(g, "#283549", [
    [330, 389],
    [934, 389],
    [864, 632],
    [423, 632],
  ]);
  poly(g, "#384357", [
    [344, 397],
    [919, 397],
    [850, 619],
    [439, 619],
  ]);
  for (let i = 0; i < 215; i++) {
    const x = (i * 103 + 47) % 1240,
      y = 280 + ((i * 71) % 480);
    rect(g, i % 5 ? "#a5c4db0b" : "#c2cef135", x, y, 4 + (i % 14), 1 + (i % 3));
  }
  for (let y = 426; y < 610; y += 14) {
    const offset = (y - 398) * 0.42;
    rect(g, "#20283762", 344 + offset, y, 575 - offset * 2, 1);
  }
  rect(g, "#121c2d", 0, 141, 1240, 43);
  rect(g, "#3d4d68", 0, 143, 1240, 5);
  rect(g, "#687892", 0, 153, 1240, 2);
  rect(g, "#0e1625", 0, 183, 1240, 8);
  for (const x of [38, 347, 811, 1192]) {
    poly(g, "#192435", [
      [x, 181],
      [x + 30, 181],
      [x + 30, 314],
      [x, 328],
    ]);
    poly(g, "#495871", [
      [x + 30, 181],
      [x + 37, 181],
      [x + 37, 309],
      [x + 30, 314],
    ]);
  }
  for (let i = 0; i < 18; i++)
    poly(g, "#8394a53d", [
      [567 + i * 13, 329],
      [576 + i * 13, 329],
      [573 + i * 13, 352],
      [564 + i * 13, 352],
    ]);
  station(g, 116, true);
  station(g, 978, false);
  block(g, 119, 456, 156, 61, "#26394a", "#475a63", "#1b293e");
  window(g, 132, 468, 40, 22, "#76a2a3");
  rect(g, "#151e2f", 200, 474, 39, 43);
  rect(g, "#dbbf75", 229, 497, 3, 3);
  label(g, "СЛУЖЕБНАЯ", 215, 468, 9, "#d2dbe3");
  block(g, 433, 344, 108, 46, "#5a3f40", "#77565a", "#342738");
  glow(g, "#f7a94bb0", 484, 391, 100, 0.32);
  window(g, 444, 356, 83, 27, "#ffd490");
  rect(g, "#813f41", 425, 337, 122, 10);
  label(g, "ЧАЙ", 488, 354, 11, "#ffdbb0");
  block(g, 340, 563, 129, 53, "#3d3a4b", "#56546b", "#282f45");
  g.beginPath();
  g.arc(402, 596, 21, Math.PI, 0);
  g.lineTo(423, 616);
  g.lineTo(381, 616);
  g.fillStyle = "#10192a";
  g.fill();
  block(g, 919, 493, 193, 90, "#414255", "#626479", "#282f43");
  glow(g, "#ef5f6b70", 1007, 500, 91, 0.58);
  const x = 970,
    y = 494;
  poly(g, "#ff7889", [
    [x, y],
    [x + 9, y + 8],
    [x + 35, y + 8],
    [x + 42, y + 2],
    [x + 53, y + 2],
    [x + 54, y - 4],
    [x + 65, y - 4],
    [x + 69, y + 8],
    [x + 57, y + 11],
    [x + 57, y + 20],
    [x + 51, y + 20],
    [x + 50, y + 15],
    [x + 25, y + 15],
    [x + 24, y + 22],
    [x + 18, y + 22],
    [x + 18, y + 13],
    [x + 8, y + 12],
  ]);
  label(g, "НОЧНАЯ ВЕТКЛИНИКА", 1015, 530, 13, "#ffb5bc");
  window(g, 937, 546, 50, 24, "#9fcbce");
  window(g, 1041, 546, 48, 24, "#9fcbce");
  rect(g, "#182c43", 997, 539, 32, 44);
  rect(g, "#a4ced299", 1003, 543, 20, 26);
  glow(g, "#fb82716e", 1024, 591, 113, 0.29);
  rect(g, "#202f43", 670, 455, 9, 47);
  glow(g, "#58dfaa85", 675, 443, 55);
  g.beginPath();
  g.arc(675, 443, 23, 0, Math.PI * 2);
  g.fillStyle = "#203d48";
  g.fill();
  g.strokeStyle = "#77e4bc";
  g.lineWidth = 3;
  g.stroke();
  g.beginPath();
  g.moveTo(662, 432);
  g.lineTo(675, 443);
  g.lineTo(668, 428);
  g.stroke();
  for (const [lx, ly] of [
    [85, 402],
    [335, 460],
    [763, 390],
    [1158, 405],
    [790, 663],
    [83, 671],
  ]) {
    glow(g, "#fdc27562", lx, ly + 39, 79, 0.36);
    rect(g, "#82909e", lx, ly - 47, 3, 88);
    rect(g, "#ffe2a8", lx - 10, ly - 47, 19, 4);
  }
  person(g, { x: 1005, y: 437 }, "#dca66a");
  person(g, { x: 544, y: 434 }, "#735e9a", 0, true);
  person(g, { x: 806, y: 469 }, "#525f78", 0, true);
  person(g, { x: 573, y: 656 }, "#466279", 0, true);
}

export function paintMovement(
  g: Ink,
  clock: number,
  p: Point,
  walking: boolean,
  edition: number | undefined,
  waiting: boolean,
  fixed: boolean,
  escort: boolean,
) {
  const trainX = ((clock / 12) % 1940) - 665;
  for (let i = 0; i < 5; i++) {
    const x = trainX + i * 132;
    block(g, x, 115, 128, 26, "#60728c", "#8e9ab4", "#3d5170");
    rect(g, "#c47772", x, 134, 128, 3);
    for (let j = 0; j < 5; j++) rect(g, "#e9cc9d", x + 8 + j * 24, 120, 14, 7);
  }
  for (const [x, number] of [
    [190, edition],
    [1050, 218],
  ] as const) {
    rect(g, "#131d30", x - 38, 258, 76, 15);
    label(
      g,
      number === undefined ? "НЕТ СВЯЗИ" : `ВЫПУСК ${number}`,
      x,
      269,
      9,
      number === 214 ? "#ffd9a1" : "#aef0c9",
    );
  }
  if (waiting) person(g, { x: 288, y: 381 }, "#954f70", 0, true);
  if (escort) {
    person(
      g,
      { x: p.x - 30, y: p.y + 12 },
      "#954f70",
      walking ? Math.round(Math.sin(clock / 62) * 2) : 0,
      true,
    );
    rect(g, "#d4aa83", p.x - 22, p.y + 2, 13, 9);
  }
  person(g, { x: 1046, y: 613 }, "#d0dde0");
  if (!fixed) {
    person(g, { x: 222, y: 332 }, "#536b89", 0, true);
    person(g, { x: 262, y: 342 }, "#686784", 0, true);
  } else {
    person(g, { x: 925, y: 324 }, "#536b89", 0, true);
  }
  person(g, p, "#738fed", walking ? Math.round(Math.sin(clock / 62) * 3) : 0);
  for (let i = 0; i < 95; i++) {
    const x = (i * 157 + clock * 0.028) % 1240,
      y = (i * 89 + clock * 0.045) % 760;
    rect(g, "#dcefff46", x, y, (i % 3) + 1, 1);
  }
}
