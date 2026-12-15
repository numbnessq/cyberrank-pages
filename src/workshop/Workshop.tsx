import { useState } from "react";
import server from "./lab.py?raw";
import scenarios from "./scenarios.py?raw";
import client from "./client.js?raw";
import markup from "./index.html?raw";
import css from "./style.css?raw";
import check from "./check.py?raw";
import {
  readResult,
  workshopTasks,
  type WorkshopLog,
  type WorkshopResult,
  type TaskId,
} from "./results";
import "./workshop.css";

function download(name: string) {
  // Package the same source as a single portable script, including local UI assets.
  const source =
    name === "check.py"
      ? check
      : server
          .replace("from scenarios import CATALOG", () => scenarios)
          .replace(
            /^ASSETS = .+$/m,
            () =>
              "ASSETS = {k: v.encode() for k,v in " +
              JSON.stringify({
                "index.html": markup,
                "client.js": client,
                "style.css": css,
              }) +
              ".items()}",
          );
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([source], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

type Props = {
  log?: WorkshopLog;
  save: (id: TaskId, result: WorkshopResult) => Promise<boolean>;
};
export function Workshop({ log = {}, save }: Props) {
  const [notice, setNotice] = useState("");
  const [group, setGroup] = useState("P0");
  const [task, setTask] = useState<TaskId>("B1");
  return (
    <section className="workshop">
      <div>
        <small>
          Локальная практика · {Object.keys(log).length} из{" "}
          {Object.keys(workshopTasks).length}
        </small>
        <h2>Мастерская пентеста</h2>
        <p>
          Сравни ответы сервиса, приложи доказательства к отчёту и исправь
          правило. Начни с заказа Иры.
        </p>
        <label>
          Раздел
          <select
            value={group}
            onChange={(event) => {
              const next = event.target.value;
              setGroup(next);
              setTask((next === "P0" ? "B1" : next + "1") as TaskId);
            }}
          >
            {Object.entries({
              P0: "Первые пять заданий",
              A: "Сети",
              B: "Доступ и сессии",
              C: "Ввод и вывод",
              D: "Логика и API",
              E: "Системы и анализ",
              F: "Отчёты и составные случаи",
            }).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <div className="workshop-list">
          {Object.entries(workshopTasks)
            .filter(([id], i) =>
              group === "P0" ? i < 5 : id.startsWith(group),
            )
            .sort(([a], [b]) =>
              group === "P0" ? 0 : Number(a.slice(1)) - Number(b.slice(1)),
            )
            .map(([code, entry]) => {
              const id = code as TaskId;
              const item = log[id];
              return (
                <button
                  key={id}
                  aria-pressed={id === task}
                  onClick={() => setTask(id)}
                >
                  <b>{id}</b> {entry.title}{" "}
                  {item && <span>✓ {100 - item.hints * 5}/100</span>}
                </button>
              );
            })}
        </div>
      </div>
      <div>
        <small>
          {task} · L{workshopTasks[task].level}
        </small>
        <h3>{workshopTasks[task].title}</h3>
        <p>{workshopTasks[task].mission}</p>
        <p>{workshopTasks[task].scope}</p>
        <h3>Запуск</h3>
        <p>
          Скачай стенд. В папке загрузки открой терминал и выполни команду для
          Python 3.10 или новее.
        </p>
        <button className="primary" onClick={() => download("lab.py")}>
          Скачать lab.py
        </button>
        <code>python3 lab.py --port 0 --task {task}</code>
        <p>
          В Windows замени python3 на py. Открой адрес из терминала. Стенд
          работает 60 минут на 127.0.0.1.
        </p>
        <details>
          <summary>Проверка из терминала</summary>
          <button onClick={() => download("check.py")}>Скачать check.py</button>
          <p>
            Сохрани рядом со стендом. Выполни для проверки эталона и ошибочных
            правил
          </p>
          <code>python3 check.py {task}</code>
          <p>Для проверки своего отчёта в macOS или Linux</p>
          <code>
            python3 check.py {task} --report &lt; CyberRank-{task}.json
          </code>
        </details>
        <h3>Сохранить результат</h3>
        <p>
          Загрузи JSON после успешной проверки. В профиль попадут только номер
          варианта и число подсказок. Это самопроверка без XP и OVR.
        </p>
        <label>
          Отчёт стенда
          <input
            type="file"
            accept=".json"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                if (file.size > 32768) throw Error();
                const [id, result] = readResult(await file.text());
                if (await save(id, result)) {
                  setTask(id);
                  setGroup(id[0]);
                  setNotice("Результат " + id + " сохранён.");
                }
              } catch {
                setNotice(
                  "Нужен JSON-отчёт после успешной проверки в мастерской.",
                );
              }
            }}
          />
        </label>
        <div role="status">{notice}</div>
      </div>
    </section>
  );
}
