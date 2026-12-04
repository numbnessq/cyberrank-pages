import { useId, useState } from "react";

export const definitions: Record<string, string> = {
  CVE: "Публичный идентификатор записи о конкретной уязвимости.",
  CVSS: "Система оценки технической серьёзности уязвимости.",
  SSRF: "Ситуация, когда сервер выполняет запрос к неожиданному адресу под влиянием входных данных.",
  IDOR: "Нарушение контроля доступа к объекту, который выбирается по идентификатору.",
  SIEM: "Средство сбора, поиска и сопоставления событий безопасности.",
  IOC: "Наблюдаемый признак возможной компрометации, требующий проверяемого контекста.",
  DNS: "Служба, которая сопоставляет доменные имена с адресами и другими записями.",
  TCP: "Протокол, который передаёт поток байтов между двумя сторонами с подтверждениями и порядком доставки.",
  TTL: "Срок жизни. В записи DNS ограничивает срок использования закэшированного ответа.",
  HTTP: "Протокол запросов клиента и ответов сервера.",
  HMAC: "Код подлинности сообщения, вычисленный хеш-функцией с общим секретным ключом.",
  Base64: "Представление двоичных данных печатными символами, которое можно декодировать без ключа.",
  XOR: "Побитовая операция, которая даёт единицу при разных входных битах.",
  RSA: "Семейство схем с открытым и закрытым ключами для подписи и шифрования.",
  JSON: "Текстовый формат структурированных данных с объектами, массивами и простыми значениями.",
  MFA: "Подтверждение личности с использованием нескольких факторов разных типов.",
  CTF: "Учебное соревнование, в котором участник решает задачи и подтверждает ответы флагами.",
  "AD DS": "Служба каталогов Microsoft для учёта пользователей, компьютеров, групп и других объектов домена.",
  LDAP: "Протокол работы с каталогом, например поиска и чтения доступных записей.",
  XSS: "Нарушение, при котором приложение обрабатывает недоверенные данные как выполняемый код в браузере.",
  SQLi: "Инъекция SQL. Входное значение ошибочно интерпретируется как часть SQL-команды.",
  "MITRE ATT&CK": "Справочник наблюдаемых целей и способов действий противников, используемый для анализа и защиты.",
  SOC: "Команда или центр, который отслеживает события безопасности и координирует первичный разбор.",
  ACL: "Список правил, определяющих доступ субъектов к ресурсу.",
  SBOM: "Перечень программных компонентов и зависимостей конкретной поставки.",
  RPO: "Допустимый период потери данных при восстановлении.",
  RTO: "Целевое время, за которое должна восстановиться рабочая функция.",
};

const terms = new RegExp(
  "(?<![\\p{L}\\p{N}])(" +
  Object.keys(definitions).sort((a, b) => b.length - a.length).join("|") +
  ")(?![\\p{L}\\p{N}])", "gu",
);

function Term({ word }: { word: string }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const id = useId();
  return <span className="glossary-term" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
    <button type="button" aria-expanded={open} aria-describedby={open || hover ? id : undefined}
      onClick={() => setOpen(!open)} onBlur={() => setOpen(false)} onKeyDown={(event) => {
        if (event.key === "Escape") { setOpen(false); setHover(false); }
      }}>{word}</button>
    {(open || hover) && <span id={id} role="tooltip" className="glossary-definition">{definitions[word]}</span>}
  </span>;
}

export function GlossaryText({ text }: { text: string }) {
  return <>{text.split(terms).map((part, index) => Object.hasOwn(definitions, part) ? <Term key={index} word={part} /> : part)}</>;
}

export function Glossary() {
  const [query, setQuery] = useState("");
  const rows = Object.entries(definitions).filter(([term, meaning]) => (term + " " + meaning).toLowerCase().includes(query.trim().toLowerCase()));
  return <article className="assessment entry-mission">
    <h1>Глоссарий</h1>
    <label className="case-field">Найти термин<input value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    <dl>{rows.map(([term, meaning]) => <div key={term}><dt><strong>{term}</strong></dt><dd>{meaning}</dd></div>)}</dl>
    {!rows.length && <p role="status">Термины не найдены.</p>}
  </article>;
}
