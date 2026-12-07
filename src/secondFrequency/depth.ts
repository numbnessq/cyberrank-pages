import type { Footprint, Point } from "./district.ts";

export type Solid = Footprint & { height: number };

// A ray from a sprite pixel advances equally along both world axes
// as its height above the ground increases.
function coversSample(feet: Point, solid: Solid, dx: number, up: number) {
  const x = feet.x + dx / 64 - up / 32;
  const y = feet.y - dx / 64 - up / 32;
  const entry = Math.max(solid.x - x, solid.y - y, 0);
  const exit = Math.min(
    solid.x + solid.w - x,
    solid.y + solid.d - y,
    solid.height / 32,
  );
  return entry < exit;
}

const spriteRows = [12, 24, 35];
const spriteColumns = [-7, 0, 7];
export function spriteOverlaps(feet: Point, solid: Solid) {
  return spriteRows.some((up) =>
    spriteColumns.some((dx) => coversSample(feet, solid, dx, up)),
  );
}

export function inFrontOf(feet: Point, solid: Footprint) {
  return feet.x >= solid.x + solid.w || feet.y >= solid.y + solid.d;
}

export function solidDepth(solid: Footprint) {
  return solid.x + solid.y + solid.w + solid.d;
}

export function actorDepth(feet: Point, solids: readonly Solid[]) {
  let depth = feet.x + feet.y;
  for (const solid of solids) {
    if (inFrontOf(feet, solid) && spriteOverlaps(feet, solid)) {
      depth = Math.max(depth, solidDepth(solid) + 0.05);
    }
  }
  return depth;
}
