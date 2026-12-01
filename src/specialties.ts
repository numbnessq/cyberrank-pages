import { careerReady, careerRoutes } from "./careers.ts";
import type { Profile } from "./model.ts";
const legacySpecialties = [
  {
    id: "network",
    name: "Сетевой аналитик",
    skills: ["dns", "tcp"],
    lab: "network-observation",
    labName: "Разбор сетевого трафика",
  },
  {
    id: "soc",
    name: "Аналитик SOC",
    skills: ["logs", "json"],
    lab: "soc-session",
    labName: "Корреляция журнала SOC",
  },
  {
    id: "systems",
    name: "Системный специалист",
    skills: ["linux", "logs"],
    lab: "linux-file-preservation",
    labName: "Практикум Linux CLI",
  },
];
export const specialties = [...legacySpecialties, ...careerRoutes];
export function qualified(p: Profile, s: (typeof specialties)[number]) {
  return (
    (!careerRoutes.some((route) => route.id === s.id) || careerReady(p)) &&
    s.skills.every((id) => p.completed.includes(id)) &&
    !!p.labBadges?.includes(s.lab)
  );
}
export function activeTitle(p: Profile) {
  return (
    specialties.find((s) => s.id === p.specialization && qualified(p, s))
      ?.name || "Рекрут"
  );
}
export function rank(ovr: number) {
  return ovr >= 95
    ? "Legend"
    : ovr >= 85
      ? "Expert"
      : ovr >= 70
        ? "Senior"
        : ovr >= 55
          ? "Middle"
          : ovr >= 40
            ? "Junior"
            : ovr >= 20
              ? "Trainee"
              : "Recruit";
}
