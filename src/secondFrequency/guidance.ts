import type { Chapter } from "./story.ts";

export const northNote = "Север · 214 · 22:10";
export const eastNote = "Восток · 218 · 23:42";
export const eastDirection =
  "Вход с восточной стороны, проходите мимо чайного киоска!";
export const boothDirection =
  "Обе панели обслуживают из низкой будки у северного входа. Служебная дверь со двора.";

export function investigationObjective(s: Chapter): string {
  if (s.morning) {
    const m = s.morning;
    if (m.closed) return "Четыре минуты · дело закрыто";
    if (m.accepted)
      return m.method === "visit"
        ? "Отнести исправление Вере у восточного входа"
        : m.method === "call"
          ? "Дослушать разговор с Верой"
          : "Сообщить Вере об исправлении";
    if (m.lead && m.lead !== "event" && !m.found.includes("handoff"))
      return "Взять акт передачи смены у Веры";
    if (s.room !== "dispatch")
      return "Поговорить с Верой или зайти на пост у синей восьмёрки";
    return m.lead
      ? "Проверить выбранную версию по документам"
      : "Прочитать черновик Дани на столе";
  }
  if (s.finished) return "Глава пройдена";
  if (s.interview) return "Проверить рабочий телефон";
  if (s.room === "reception" && !s.heldDoor)
    return s.askedDoor ? "Лёха попросил придержать дверь" : "Подойти к Лёхе";
  if (s.fixed)
    return s.seenStreet ? "Лёха ждёт на кухне" : "Взглянуть на табло с улицы";
  if (s.route === "escort" && !s.patient)
    return "Проводить женщину к красной таксе";
  if (s.deskOpened || s.evidence.dnsNorth || s.evidence.dnsEast) {
    if (s.room !== "office")
      return "Вернуться к пульту в будке у северного входа";
    if (!s.evidence.dnsNorth || !s.evidence.dnsEast)
      return "Обе панели запрашивают одно имя. Возвращается ли один адрес?";
    if (!s.evidence.httpNorth || !s.evidence.httpEast)
      return "Адреса разные. Какой выпуск отдаёт каждый узел?";
    return "Проверить временную настройку северного табло и сверить результат";
  }
  if (
    s.room === "office" ||
    s.boothLead ||
    (s.evidence.gate && s.evidence.east && s.evidence.receipt)
  )
    return "Осмотреть пульт в будке у северного входа";
  if (s.evidence.gate && s.evidence.east)
    return "Узнать, откуда северная панель получает выпуск 214";
  if (s.evidence.gate)
    return "У восточного входа тоже висит табло. Что показывает оно?";
  if (s.evidence.east) return "Почему у северной решётки ждут люди?";
  if (s.heldDoor)
    return "Посмотреть табло у восточного входа за чайным киоском";
  return "Что написано на северном табло?";
}
