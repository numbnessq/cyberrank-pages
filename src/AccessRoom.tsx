import { useState, type FormEvent } from "react";
import { writeupFields } from "./ctf";
import type { PracticeEntry } from "./practiceJournal";
import "./accessRoom.css";

export const accessRoomId = "room-object-access";
const hints = [
  "Роль у сотрудников одна. Сверьте, кому принадлежит объект в каждой строке.",
  "Проверьте отдельно, может ли сотрудник открыть собственный объект. Для чужого и отсутствующего сравните видимый отклик.",
  "Успех положен только владельцу. Для отказов внешний ответ в этом сервисе одинаковый, а журнал фиксирует решение о доступе.",
];
const exercises = [
  { title: "Проверка черновиков", action: "Чтение", people: ["Ира", "Лев"], noun: "черновик" },
  { title: "Финал: отчёты смены", action: "Выгрузка", people: ["Лина", "Марат"], noun: "отчёт" },
];

function makeRound(index: number) {
  const identity = exercises[index];
  const keys = Array.from({ length: 3 }, () => crypto.randomUUID().slice(0, 8));
  const owners = [identity.people[0], identity.people[1], "Объект отсутствует"];
  const rows = keys.map((id, i) => ({ id, owner: owners[i], expected: i === 0 ? "200" : "404" }));
  const shift = crypto.getRandomValues(new Uint8Array(1))[0] % rows.length;
  return { ...identity, rows: [...rows.slice(shift), ...rows.slice(0, shift)] };
}

export function AccessRoom({ entry, save }: { entry?: PracticeEntry; save: (value: string) => Promise<boolean> }) {
  const [rounds] = useState(() => exercises.map((_, index) => makeRound(index)));
  const [phase, setPhase] = useState(0);
  const [help, setHelp] = useState(0);
  const [passed, setPassed] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [notice, setNotice] = useState("");
  const round = rounds[phase];
  const completed = !!entry || (phase === 1 && passed);

  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const errors = round.rows.filter(({ id, expected }) => data.get(id) !== expected).length;
    if (errors) {
      setFeedback(`Не совпало проверок: ${errors} из ${round.rows.length}. Сверьте владельца и действие, затем попробуйте ещё раз.`);
      return;
    }
    setFeedback("");
    setPassed(true);
    if (phase === 1) void save("");
  }

  return <article className="assessment entry-mission access-room">
    <a className="back" href="#academy">← В Академию</a>
    <h1>Комната 1. Чей это объект?</h1>
    <p>Проверьте, отделяет ли сервис документы одного сотрудника от документов коллеги. В каждом наборе три случая: свой объект, чужой и отсутствующий.</p>
    <p className="access-room-links"><a href="#knowledge/off-access-matrix">Справка по ролям и владельцам</a>
      <a href={import.meta.env.BASE_URL + "labs/access_pilot.py"} download>Скачать стенд для 127.0.0.1</a></p>
    <details><summary>Как запустить локальный стенд</summary>
      <p>Сохраните файл, откройте его папку и выполните <code>py access_pilot.py --port 0</code> (в Linux <code>python3 access_pilot.py --port 0</code>). Откройте показанный адрес. Там видны результаты трёх контрольных проверок и записи решения. Остановите сервер клавишами Ctrl+C и запустите снова для новых объектов.</p>
      <p>Перед правкой запишите ожидаемый результат для владельца, коллеги и гостя. Путь <code>/regression</code> покажет шесть контрольных случаев с ожидаемыми и фактическими статусами. После изменения локальной политики повторите проверку командой <code>python3 access_pilot.py --regression</code>. Проверьте, что оба владельца сохранили доступ, а отказы возвращают одинаковый ответ.</p>
    </details>
    {(!entry || passed) && <section aria-labelledby="access-step">
      <h2 id="access-step">{round.title}</h2>
      <p><b>{round.action}</b> · пользователь {round.people[0]} · роль «Редактор»</p>
      <p>У владельца есть доступ. Этот сервис скрывает чужие объекты тем же статусом, что возвращает для отсутствующих. Укажите по одному ожидаемому статусу для каждого объекта.</p>
      <form key={phase} onSubmit={verify}>
        <fieldset className="access-room-cases" disabled={passed}>
          <legend>Объекты учебного каталога</legend>
          {round.rows.map(({ id, owner }) => <label key={id}><span>{round.noun} <code>{id}</code> · {owner}</span>
            <select name={id} required><option value="">Выберите статус</option><option value="200">200 · доступ есть</option>
              <option value="403">403 · доступ запрещён</option><option value="404">404 · объект скрыт или отсутствует</option></select>
          </label>)}
        </fieldset>
        {!passed && <button className="primary">Проверить случаи</button>}
      </form>
      {feedback && <p role="status">{feedback}</p>}
      {!passed && <>
        <button className="secondary" disabled={help >= hints.length} onClick={() => setHelp(help + 1)}>Подсказка ({help}/{hints.length})</button>
        <ol aria-live="polite">{hints.slice(0, help).map((hint) => <li key={hint}>{hint}</li>)}</ol>
      </>}
      {passed && <section className="practice-debrief">
        <h3>Почему проверка сработала</h3>
        <p>Роль разрешает вид операции, а принадлежность объекта решает, чьи данные доступны. IDOR возникает, когда сервис выбирает объект по идентификатору и пропускает проверку доступа к нему. Для чужого и отсутствующего объектов внешний ответ здесь одинаковый. Журнал позволяет отличить разрешение от отказа, не раскрывая содержимое документа.</p>
        <pre className="mission-log">{round.rows.map(({ id, expected }) => `${round.people[0]} ${id} · ${expected} · ${expected === "200" ? "allowed" : "denied"}`).join("\n")}</pre>
        {phase === 0 && <button className="primary" onClick={() => { setPhase(1); setHelp(0); setPassed(false); }}>Перейти к финалу</button>}
      </section>}
    </section>}
    {completed && <section className="practice-debrief">
      <h2>Комната пройдена</h2>
      <p>Оставьте короткий вывод. Он появится в профиле в разделе «Мои разборы».</p>
      {entry?.note && <details><summary>Последний сохранённый вывод</summary><p className="practice-note">{entry.note}</p></details>}
      <form onSubmit={async (event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const note = writeupFields.map(([key, title]) => `${title}: ${String(values.get(key)).trim()}`).join("\n");
        setNotice(await save(note) ? "Вывод сохранён." : "Не удалось сохранить вывод.");
      }}>
        {writeupFields.map(([key, title]) => <label className="case-field" key={key}>{title}<textarea name={key} required rows={2} maxLength={200} /></label>)}
        <button className="secondary">Сохранить вывод</button>
      </form>
      {notice && <p role="status">{notice}</p>}
    </section>}
  </article>;
}
