export const roomStages = [
  ["theory", "Теория"], ["practice", "Практика"], ["labs", "Лаборатории"], ["exam", "Экзамен"],
] as const;
export type RoomStage = (typeof roomStages)[number][0];
type LabLink = { title: string; href: string; credit?: string };
export type CourseRoom = {
  id: string; title: string; goal: string; group: string; topics: string[]; labs: LabLink[];
};

const local = (id: string, title: string): LabLink => ({ href: "labs/" + id, title, credit: id });
const link = (href: string, title: string, credit?: string): LabLink => ({ href, title, credit });
const ctf = (id: string, title: string) => link("ctf/" + id, title, id);
const review = local("review-document-policy", "Ревью прав документа");
const workflow = local("review-publication-failure", "Ревью отказа публикации");
const traffic = local("network-observation", "Разобрать сбой по сетевому трафику");
const gatewayTrace = local("web-gateway-trace", "Проследить запрос от DNS до HTTP 503");
const bashSummary = local("bash-auth-summary", "Bash: собрать сводку отказов входа");
const soc = local("soc-session", "Собрать свидетельства о событии сессии");
const idor = link("room-object-access", "Чей это объект? · контроль доступа", "room-object-access");

export const courseRooms: CourseRoom[] = [
  { id: "networks", group: "Фундамент", title: "Сети и передача данных", goal: "Проследить путь запроса от DNS до маршрута и обосновать, где произошёл сбой.",
    topics: ["dns", "tcp", "cidr", "routes", "net-dns-logs"], labs: [traffic, gatewayTrace, local("network-subnet-plan", "Составить план подсети IPv4")] },
  { id: "linux", group: "Фундамент", title: "Linux и системный доступ", goal: "Работать с файлами, правами, группами и учётными записями служб.",
    topics: ["linux", "rights", "groups", "services"], labs: [local("linux-file-preservation", "Сохранить копию журнала"), local("linux-file-permissions", "Настроить права на журнал"), bashSummary] },
  { id: "http", group: "Фундамент", title: "HTTP и сессии", goal: "Связать запрос с ответом и проверить, где заканчивается действие сессии.",
    topics: ["http", "cookies", "headers", "auth", "off-http-evidence", "off-session"], labs: [gatewayTrace, local("web-trace-reading", "Трассировка HTTP"), ctf("http-outcome", "Проверить исход HTTP в Python")] },
  { id: "data", group: "Фундамент", title: "Форматы данных и автоматизация", goal: "Разобрать структурированные данные и проверить, что программа сохраняет нужный смысл.",
    topics: ["json", "schema"], labs: [local("python-log-report", "Построить отчёт из журнала в Python"), ctf("auth-ids", "Выделить уникальные отказы в журнале"), bashSummary] },
  { id: "access", group: "Веб и оценка защиты", title: "Контроль доступа", goal: "Проверить, к каким объектам имеют доступ владелец, коллега и гость.",
    topics: ["off-access-matrix", "owasp-a01", "owasp-a07", "web-audit-tests", "cv-iam"], labs: [idor, review, local("access-regression-evidence", "Проверить права после исправления"), local("asvs-report-authorization", "Проверить доступ к отчёту по ASVS 5.0"), link("policy-studio", "Настроить правила доступа к архиву", "policy-studio")] },
  { id: "appsec", group: "Веб и оценка защиты", title: "AppSec и OWASP Top 10", goal: "Превратить требования к веб-безопасности в проверяемые условия выпуска.",
    topics: ["web-requirements", "owasp-a02", "owasp-a04", "owasp-a05", "owasp-a06", "cv-appsec"], labs: [review, ctf("body-length", "Сверить длину тела HTTP-ответа")] },
  { id: "testing", group: "Веб и оценка защиты", title: "Планирование пентеста", goal: "Зафиксировать границы проверки, собрать наблюдения и оценить приоритет исправления.",
    topics: ["scope", "assets", "severity", "evidence", "cv-pentest"], labs: [traffic, local("web-trace-reading", "Подтвердить вывод по цепочке HTTP")] },
  { id: "reporting", group: "Веб и оценка защиты", title: "Отчёт и повторная проверка", goal: "Собрать воспроизводимые свидетельства и убедиться, что исправление сохраняет рабочий сценарий.",
    topics: ["report", "off-workflow", "off-report-quality", "cv-audit"], labs: [workflow, link("local-practice/control-retest", "Проверка исправлений по журналам Python")] },
  { id: "soc", group: "Защита и эксплуатация", title: "SOC и расследование", goal: "Связать журналы, оценить качество сигнала и передать вывод следующей смене.",
    topics: ["logs", "events", "incident", "def-detection", "owasp-a09", "cv-soc", "soc-handoff"], labs: [soc, local("soc-export-timeline", "Собрать хронологию экспорта для передачи смены"), local("soc-detection-validation", "Оценить ложный сигнал и пропуск"), local("python-log-report", "Сформировать отчёт из журнала"), ctf("log-rate", "Посчитать частоту отказов")] },
  { id: "attack-basics", group: "Защита и эксплуатация", title: "MITRE ATT&CK · тактики", goal: "Читать матрицу и выбирать тактику по цели наблюдаемого действия.",
    topics: ["attack-basics", "attack-before", "attack-host", "attack-visibility", "attack-identity", "attack-data"], labs: [soc, ctf("process-chain", "Восстановить цепочку процессов")] },
  { id: "attack-analysis", group: "Защита и эксплуатация", title: "MITRE ATT&CK · анализ и детект", goal: "Привязать событие к технике, оценить покрытие и составить итоговый разбор.",
    topics: ["attack-mapping", "attack-detect", "attack-coverage", "attack-capstone", "cv-cti"], labs: [soc, ctf("auth-ids", "Выделить подтверждающие события аутентификации")] },
  { id: "recovery", group: "Защита и эксплуатация", title: "Устойчивость и восстановление", goal: "Сверить сроки восстановления, проверить резервную копию и разобрать последствия отказа.",
    topics: ["sys-restore", "sys-recovery-drill", "owasp-a10"], labs: [workflow, ctf("archive-index", "Сверить содержимое резервного архива")] },
  { id: "infrastructure", group: "Защита и эксплуатация", title: "Архитектура и инфраструктура", goal: "Разделять сегменты, ограничивать доступ и понимать ответственность команды при изменениях.",
    topics: ["net-zones", "net-trust", "cv-network", "cv-ot", "cv-cloud", "cv-architecture"], labs: [local("network-subnet-plan", "Разметить границы подсетей"), ctf("listener-inventory", "Разделить локальные и сетевые слушатели")] },
  { id: "devsecops", group: "Защита и эксплуатация", title: "DevSecOps и цепочка поставки", goal: "Проверять артефакты сборки и добавлять регрессии в процесс выпуска.",
    topics: ["dev-boundaries", "dev-release", "dev-validation", "security-review-workflow", "owasp-a03", "owasp-a08", "cv-devsecops", "dev-trust-ci"], labs: [workflow, ctf("bundle-mac", "Сверить подлинность содержимого")] },
  { id: "governance", group: "Оценка и карьера", title: "Риски, управление и портфолио", goal: "Перевести наблюдения в решения по рискам и показать свои навыки на проверяемых примерах.",
    topics: ["def-risk", "cv-grc", "cv-privacy", "cv-awareness", "cv-ciso", "cv-research", "cv-portfolio"], labs: [review, link("local-practice/control-retest", "Собрать доказательства повторной проверки")] },
  { id: "crypto", group: "Направления CTF", title: "Криптография", goal: "Различать кодирование, шифрование, целостность и подписи.",
    topics: ["elective-crypto-codec", "elective-crypto-xor", "elective-crypto-shift", "elective-crypto-digest", "elective-crypto-rsa"],
    labs: [link("practice-crypto-hex", "Байты в карточке", "practice-crypto-hex"), link("practice-crypto-bits", "Две битовые маски", "practice-crypto-bits"), link("practice-crypto-authenticity", "Проверка артефакта", "practice-crypto-authenticity")] },
  { id: "forensics", group: "Направления CTF", title: "Цифровая форензика", goal: "Сохранить артефакты, восстановить хронологию и объяснить границы вывода.",
    topics: ["cv-dfir", "elective-forensic-metadata", "elective-forensic-copy", "elective-forensic-timeline", "elective-forensic-snapshot", "elective-forensic-confidence"],
    labs: [link("practice-forensic-time", "Часы двух источников", "practice-forensic-time"), link("practice-forensic-dump", "Артефакт в снимке", "practice-forensic-dump"), link("practice-forensic-trust", "Цепочка хранения", "practice-forensic-trust")] },
  { id: "reverse", group: "Направления CTF", title: "Реверс-инжиниринг", goal: "Проследить работу условий и циклов в псевдокоде и проверить гипотезу.",
    topics: ["elective-reverse-branches", "elective-reverse-strings", "elective-reverse-loops", "elective-reverse-return", "elective-reverse-trace"],
    labs: [link("practice-reverse-result", "Граничное значение", "practice-reverse-result"), link("practice-reverse-count", "Счётчик внутри цикла", "practice-reverse-count"), link("practice-reverse-early", "Два ранних выхода", "practice-reverse-early")] },
  { id: "directory", group: "Направления CTF", title: "Active Directory", goal: "Проследить членство в группах, применимость политики и изменение доступа.",
    topics: ["elective-directory-objects", "elective-directory-groups", "elective-directory-units", "elective-directory-review", "elective-directory-logs"],
    labs: [link("practice-directory-membership", "Путь к группе", "practice-directory-membership"), link("practice-directory-policy", "Граница политики", "practice-directory-policy"), link("practice-directory-change", "Применённое изменение", "practice-directory-change")] },
];

export function roomHref(id: string, stage: RoomStage = "theory", detail?: string) {
  return `#academy/${id}/${stage}${detail ? "/" + detail : ""}`;
}

export const roomLabSlug = (href: string) => href.replaceAll("/", "-");

export function resolveRoomPage(page: string) {
  const [base, id, key, detail, extra] = page.split("/");
  if (base !== "academy" || !id || extra !== undefined) return;
  const room = courseRooms.find((item) => item.id === id);
  const stage = roomStages.find(([id]) => id === (key ?? "theory"))?.[0];
  if (!room || !stage) return;
  const lab = stage === "labs" && detail ? room.labs.find(({ href }) => roomLabSlug(href) === detail) : undefined;
  if (detail && (stage === "labs" ? !lab : !room.topics.includes(detail))) return;
  return { room, stage, detail, lab };
}
