import { lessons } from "./course.ts";
import type { Profile } from "./model.ts";
export function achievements(p: Profile) {
  return [
    {
      title: "Первый подтверждённый навык",
      description: "Подтвердите одно занятие.",
      earned: p.completed.length >= 1,
    },
    {
      title: "Уверенный старт",
      description: "Подтвердите хотя бы одну тему на входной диагностике.",
      earned: !!p.placement?.length,
    },
    {
      title: "Сетевой маршрут",
      description: "Подтвердите DNS, TCP и HTTP.",
      earned: ["dns", "tcp", "http"].every((id) => p.completed.includes(id)),
    },
    {
      title: "Практик",
      description: "Сдайте один практикум с проверкой результата.",
      earned: !!p.labBadges?.length,
    },
    {
      title: "Шесть направлений",
      description:
        "Подтвердите хотя бы один базовый навык в каждом направлении.",
      earned:
        new Set(
          lessons.filter((l) => p.completed.includes(l.id)).map((l) => l.track),
        ).size === 6,
    },
  ];
}
