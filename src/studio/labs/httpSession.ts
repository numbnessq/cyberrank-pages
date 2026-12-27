export type Reply = {
  path: string;
  status: number;
  method: "GET" | "POST";
  headers: Record<string, string>;
  body: string;
};
type Section = "headers" | "body";
export function session(step: number, variant: number) {
  const rows: Reply[] = [];
  const add = (
    path: string,
    status: number,
    type: string,
    body: string,
    extra: Record<string, string> = {},
    method: Reply["method"] = "GET",
  ) => {
    const id = "R-" + (110 + variant * 13 + step * 20 + rows.length * 3);
    rows.push({
      path,
      status,
      method,
      headers: { "Content-Type": type, "X-Request-ID": id, ...extra },
      body,
    });
  };
  const json = "application/json";
  const item = step === 0 ? "P-42" : "P-44";
  const path = "/api/jobs/" + item;
  add("/desk", 200, "text/html", '<main id="queue"></main>');
  add(
    "/assets/desk.js",
    200,
    "text/javascript",
    "/* Интерфейс очереди печати */",
  );
  if (variant % 2 === 0)
    add("/api/jobs/P-41", 200, json, '{"job":"P-41","state":"PRINTED"}');
  if (step === 1)
    add(
      "/api/jobs",
      202,
      json,
      '{"accepted":true}',
      { Location: path },
      "POST",
    );
  if (step === 2) add("/api/stats", 503, json, '{"error":"statistics busy"}');
  const target = rows.length;
  const state = step === 0 ? "PAPER_EMPTY" : step === 3 ? "PRINTED" : "QUEUED";
  const time = step === 0 ? "09:15" : step === 3 ? "09:20" : "09:17";
  if (step === 2)
    add(path, 503, json, '{"error":"queue busy"}', { "Retry-After": "15" });
  else
    add(path, 200, json, JSON.stringify({ job: item, state, time }, null, 2));
  if (variant % 2 === 1)
    add("/api/jobs/P-41", 200, json, '{"job":"P-41","state":"PRINTED"}');
  add("/logo.svg", 404, "text/plain", "No logo");
  const key = step === 1 ? target - 1 : target;
  const section: Section = step === 1 || step === 2 ? "headers" : "body";
  return {
    rows,
    key,
    section,
    answer: [state, path, rows[key].headers["X-Request-ID"], time][step],
    label: [
      "Значение поля state",
      "Путь из Location",
      "Код X-Request-ID",
      "Время из ответа",
    ][step],
    action: [
      "Открыть кабинет",
      "Отправить документ",
      "Обновить статус",
      "Повторить чтение",
    ][step],
    summary: [
      "P-42 · Печать приостановлена",
      "P-44 · Документ принят",
      "P-44 · Статус недоступен",
      "P-44 · Печать завершена",
    ][step],
    finding: [
      "HTML загрузился, а запись P-42 сообщает PAPER_EMPTY. Статус HTTP 200 означает, что прочитать состояние удалось.",
      "Сервер принял задание и дал адрес для проверки. Следующий GET показывает QUEUED. Печать ещё впереди.",
      "По этому коду дежурный найдёт нужное обращение к очереди. У запроса статистики тоже 503, но другой идентификатор.",
      "В 09:20 задание P-44 завершилось. Повторный GET позволил проверить статус, не создавая ещё одну заявку.",
    ][step],
  };
}
export function inspectResponse(
  data: ReturnType<typeof session>,
  selected: number,
  tab: Section,
  value: string,
) {
  const row = data.rows[selected];
  if (!row) return "Сначала выбери запрос в таблице.";
  if (selected !== data.key) {
    if (row.path === "/desk")
      return "Здесь разметка страницы. Данные принтера приходят отдельным запросом.";
    if (row.status === 404)
      return "Это значок сайта. Он не сообщает, что происходит с документом.";
    if (row.path === "/api/stats")
      return "У статистики своя ошибка. Проверь путь запроса конкретного задания.";
    if (data.rows[data.key].method === "POST")
      return "В этой строке браузер читает данные. Выбери действие с методом POST.";
    return "Сверь номер задания в пути и метод запроса.";
  }
  if (tab !== data.section)
    return data.section === "body"
      ? "Перейди во вкладку «Ответ». Там данные самого задания."
      : "Открой заголовки ответа. Там служебные поля.";
  if (value.trim() !== data.answer)
    return "Нужное обращение выбрано. Проверь значение поля, включая регистр. Кавычки не нужны.";
  return "";
}
