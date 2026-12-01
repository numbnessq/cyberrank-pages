import { baseLessons, tracks, upcoming, type Track } from "./course.ts";
import type { Profile } from "./model.ts";
const practiceFor: Record<string, string> = {
  linux: "linux-file-preservation",
  tcp: "network-observation",
  logs: "soc-session",
  cidr: "network-subnet-plan",
  rights: "linux-file-permissions",
  http: "web-trace-reading",
};
export function evidence(p: Profile, id: string) {
  const confirmed = p.completed.includes(id);
  const theory = confirmed ? 75 : 0,
    exam = confirmed ? 80 : 0;
  const practice = p.labBadges?.includes(practiceFor[id]) ? 30 : 0;
  const retention = (p.reviews?.[id]?.streak || 0) * 49.5;
  const mastery = confirmed
    ? Math.min(
        59,
        Math.round(
          0.2 * theory + 0.4 * practice + 0.3 * exam + 0.1 * retention,
        ),
      )
    : 0;
  return { theory, practice, exam, retention, mastery };
}
export function ratings(p: Profile) {
  const values = {} as Record<Track, number>;
  for (const t of Object.keys(tracks) as Track[]) {
    const course = baseLessons.filter((l) => l.track === t);
    values[t] = Math.round(
      course.reduce((sum, l) => sum + evidence(p, l.id).mastery, 0) /
        (course.length + upcoming[t].length),
    );
  }
  const xp = p.completed.length * 50;
  return {
    values,
    ovr: Math.round(Object.values(values).reduce((a, b) => a + b, 0) / 6),
    xp,
    level: 1 + Math.floor(xp / 100),
  };
}
