import { events, jobs } from "./track.ts";

export type Cell = string | number | null;
export type Table = { columns: string[]; values: Cell[][] };
export type SQLResult = { ok: boolean; message: string; table?: Table };
export type SqlDatabase = {
  run: (s: string, args?: Cell[]) => unknown;
  exec: (s: string) => Table[];
  close: () => void;
};
export type SQLite = { Database: new () => SqlDatabase };
const goals = [
  "SELECT job, state FROM events",
  "SELECT time, state FROM events WHERE job='P-42'",
  "SELECT state FROM events WHERE job='P-42' ORDER BY time DESC LIMIT 1",
  "SELECT job, COUNT(*) FROM events GROUP BY job",
  "SELECT jobs.job, jobs.room FROM jobs JOIN events ON jobs.job=events.job WHERE events.state='PAPER_EMPTY'",
  "SELECT time,state FROM events WHERE job='P-45' ORDER BY time DESC LIMIT 1",
];
const feedback = [
  "Получилась история всей смены. Один документ встречается в нескольких строках, потому что каждая строка описывает отдельное событие.",
  "У P-42 три события. Запись об отсутствии бумаги сохранилась и после того, как принтер завершил работу.",
  "Последнее состояние P-42 — PRINTED. Фильтр оставил только этот документ, сортировка подняла свежую запись, LIMIT вернул одну строку.",
  "У P-42 три события, у P-41 два. COUNT(*) считает строки внутри каждой группы, даже когда номера заданий совпадают.",
  "Оба сообщения об отсутствии бумаги относятся к залу «Юг». Теперь можно проверять конкретный принтер. Выборка сама по себе не устанавливает причину повторения.",
  "В 09:22 сервер отказал в отмене. В 09:23 принтер сообщил PAPER_EMPTY. К 09:24 в журнале нет подтверждения отмены. Дежурному стоит проверить бумагу в зале «Юг», а владельцу общего компьютера передать время и номер обращения для проверки.",
];
const checks = [
  /\bFROM\b/i,
  /\bWHERE\b/i,
  /\bORDER\s+BY\b/i,
  /\bGROUP\s+BY\b/i,
  /\bJOIN\b/i,
  /\bORDER\s+BY\b/i,
];
const guide = [
  "Укажи таблицу после FROM.",
  "Добавь условие WHERE для нужного номера.",
  "Отсортируй по времени через ORDER BY. Нужна только самая свежая строка.",
  "Собери строки одного документа через GROUP BY.",
  "Свяжи таблицы через JOIN по номеру job.",
  "Отсортируй события нужного документа по времени и оставь самое позднее.",
];
function prepare(db: SqlDatabase, variant: boolean) {
  db.run(
    "CREATE TABLE events(time TEXT,job TEXT,state TEXT); CREATE TABLE jobs(job TEXT PRIMARY KEY,room TEXT,pages INTEGER)",
  );
  for (const row of jobs) db.run("INSERT INTO jobs VALUES(?,?,?)", [...row]);
  for (const row of events)
    db.run("INSERT INTO events VALUES(?,?,?)", [...row]);
  if (variant) {
    // Different order, room and outcome to distinguish working queries from constant answers.
    db.run("UPDATE jobs SET room='Запад' WHERE job='P-42'");
    db.run("INSERT INTO jobs VALUES ('P-47','Восток',3)");
    db.run(
      "INSERT INTO events VALUES ('10:02','P-42','QUEUED'),('09:58','P-42','ACCEPTED'),('10:07','P-47','PAPER_EMPTY'),('10:11','P-45','PRINTED'),('09:59','P-45','QUEUED')",
    );
  }
  db.run("PRAGMA query_only=ON");
}
function matches(a: Table, b: Table) {
  const rows = (t: Table) => t.values.map((r) => JSON.stringify(r)).sort();
  return (
    a.columns.length === b.columns.length &&
    JSON.stringify(rows(a)) === JSON.stringify(rows(b))
  );
}
function explain(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes("ambiguous column"))
    return "Поле встречается в обеих таблицах. Уточни имя, например jobs.job.";
  if (msg.includes("no such column"))
    return "Не найден столбец. Проверь схему и заключи текстовые значения в одинарные кавычки.";
  if (msg.includes("no such table"))
    return "Такой таблицы нет. На стенде есть events и jobs.";
  return "SQLite не смогла прочитать запрос. " + msg.slice(0, 120);
}
export function query(SQL: SQLite, step: number, input: string): SQLResult {
  const sql = input.trim().replace(/;$/, "").trim();
  const code = sql.replace(/'(?:''|[^'])*'/g, "''");
  const reject = (message: string, table?: Table) => ({
    ok: false,
    message,
    table,
  });
  if (
    !goals[step] ||
    sql.length > 600 ||
    !/^select\b/i.test(code) ||
    /[;\0]|--|\/\*/.test(code)
  )
    return reject(
      "Введи один запрос SELECT длиной до 600 символов без комментариев.",
    );
  if (/["\x60[\]]/.test(code))
    return reject(
      "Пиши имена столбцов без кавычек, а текстовые значения в одинарных кавычках.",
    );
  const source =
    code.split(/\bfrom\b/i)[1]?.split(/\b(?:where|order|group|limit)\b/i)[0] ??
    "";
  // Small read-only teaching language. Bound both the join size and available functions.
  if (
    (code.match(/\bselect\b/gi)?.length ?? 0) > 1 ||
    (code.match(/\bjoin\b/gi)?.length ?? 0) > 1 ||
    /\b(?:with|union|pragma|attach|detach|recursive|sqlite_\w+)\b/i.test(
      code,
    ) ||
    /\b(?!(?:count|sum|min|max|avg|where|in|on|and|or|not|select|by|as|distinct)\b)[\w]+\s*\(/i.test(
      code,
    ) ||
    source.includes(",")
  )
    return reject(
      "На стенде доступны две таблицы, один JOIN и простые агрегаты, например COUNT(*).",
    );
  let table: Table | undefined;
  for (const variant of [false, true]) {
    const db = new SQL.Database();
    try {
      prepare(db, variant);
      const actual = db.exec(sql)[0],
        expected = db.exec(goals[step])[0];
      if (!variant) table = actual;
      if (!checks[step].test(code)) return reject(guide[step], table);
      if (!actual || !matches(actual, expected)) {
        if (variant)
          return reject(
            "На видимых данных совпало, но при смене записей результат расходится. Проверь условие и порядок строк.",
            table,
          );
        if (!actual)
          return reject(
            "Запрос выполнен, но строк нет. Проверь регистр и условие фильтра.",
          );
        if (actual.columns.length !== expected.columns.length)
          return reject(
            "Проверь, какие столбцы запрошены и в каком порядке. Сейчас их " +
              actual.columns.length +
              ".",
            table,
          );
        if (actual.values.length !== expected.values.length)
          return reject(
            "Число строк не совпало. Проверь отбор, повторы и группировку.",
            table,
          );
        return reject(
          "Число строк совпало. Проверь значения и порядок столбцов.",
          table,
        );
      }
    } catch (e) {
      return reject(explain(e));
    } finally {
      db.close();
    }
  }
  return { ok: true, message: feedback[step], table };
}
