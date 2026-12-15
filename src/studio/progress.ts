import { appLessons, type Track } from "../course.ts";
import type { Profile } from "../model.ts";
export const introIds = ["internet", "ip", "dns", "tcp", "http"];
export const journey = [
  ...introIds.map((id) => ({
    id: "start/" + id,
    track: (id === "http" ? "WEB" : "NET") as Track,
  })),
  ...appLessons.map(({ id, track }) => ({ id, track })),
];
export type Study = Record<string, number>;
export function validStudy(x: unknown): x is Study {
  return (
    !!x &&
    typeof x === "object" &&
    !Array.isArray(x) &&
    Object.entries(x).every(
      ([key, v]) =>
        journey.some((a) => a.id === key) &&
        Number.isInteger(v) &&
        v >= 1 &&
        v <= 3,
    )
  );
}
export function legacyStudy() {
  const study: Study = {};
  for (const id of introIds) {
    const n = Number(localStorage.getItem("cyberrank.network.v1." + id));
    if (Number.isInteger(n) && n >= 1 && n <= 3) study["start/" + id] = n;
  }
  return study;
}
export function advance(p: Profile, id: string, step: number) {
  if (!journey.some((u) => u.id === id) || step !== (p.study?.[id] ?? 0) + 1)
    return p;
  return { ...p, study: { ...p.study, [id]: step } };
}
export function growth(p: Profile, track?: Track) {
  const topics = track ? journey.filter((u) => u.track === track) : journey;
  const xp = topics.reduce(
    (n, u) => n + ([0, 5, 15, 35][p.study?.[u.id] ?? 0] ?? 0),
    0,
  );
  return { xp, ratio: xp / (35 * topics.length) };
}
// Early lessons make a visible difference. The remaining distance shrinks as exam credit grows.
export function adjusted(base: number, ratio: number) {
  return Math.round(base + (99 - base) * 0.4 * Math.sqrt(ratio));
}
