import { useState } from "react";
import { Radio, Headphones } from "lucide-react";
import {
  episodes,
  ports,
  receivers,
  resume,
  type Broadcast,
  type Move,
} from "./story";
import "./broadcast.css";

const inspectLabels = [
  "Запросить адрес студии",
  "Открыть ведомость служб",
  "Прочитать записку Аси",
  "Осмотреть рабочую папку",
];
export function BroadcastInvite({ saved }: { saved?: Broadcast }) {
  const phase = resume(saved).scene;
  return (
    <section className="radio-invite">
      <Radio aria-hidden="true" />
      <div>
        <small>Радио «Пристань» · первая смена</small>
        <h2>
          {phase === 4 ? "Утренний выпуск в эфире" : "До эфира — одна песня"}
        </h2>
        <p>
          {phase === 4
            ? "Ася передала расписание парома. В эфирном листе сохранён разбор смены."
            : "Мира по рации: «У причала ждут расписание. А у меня в наушниках вчерашний выпуск. Покрутишь со мной пульт?»"}
        </p>
        <a className="primary action-link" href="#first-shift">
          {!saved
            ? "Ответить Мире"
            : phase === 4
              ? "Открыть эфирный лист"
              : "Вернуться за пульт"}
        </a>
      </div>
    </section>
  );
}
type Props = {
  saved?: Broadcast;
  act: (move: Move) => Promise<void>;
  reset: () => Promise<void>;
};
export function BroadcastDesk({ saved, act, reset }: Props) {
  const s = resume(saved);
  const scene = episodes[s.scene];
  const [path, setPath] = useState("/");
  const [method, setMethod] = useState("GET");
  const [command, setCommand] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(tool: string, value = "") {
    if (busy) return;
    setBusy(true);
    try {
      await act({ scene: s.scene, tool, value });
    } finally {
      setBusy(false);
    }
  }
  async function rewind() {
    if (!window.confirm("Стереть эфирный лист этой репетиции и начать заново?"))
      return;
    await reset();
    setCommand("");
    setMethod("GET");
    setPath("/");
  }
  return (
    <article className="broadcast">
      <a href="#home">← Центр подготовки</a>
      <header>
        <small>
          <Radio size={16} /> Радио «Пристань» · локальная симуляция
        </small>
        <h1>{scene ? scene.title : "Вы в эфире"}</h1>
        <ol aria-label="Ход смены">
          {episodes.map((e, i) => (
            <li
              key={e.lesson}
              aria-current={i === s.scene ? "step" : undefined}
            >
              {i < s.scene ? "✓ " : ""}
              {e.title}
            </li>
          ))}
        </ol>
      </header>
      {s.lastWin && (
        <blockquote className="air-confirm" role="status">
          {s.lastWin}
        </blockquote>
      )}
      {scene ? (
        <>
          <section className="radio-call">
            <Headphones aria-hidden="true" />
            <div>
              <strong>{scene.speaker}</strong>
              <small>{scene.role}</small>
              <p>{scene.line}</p>
            </div>
          </section>
          <fieldset className="radio-desk" disabled={busy}>
            <legend>
              {
                [
                  "Приёмник студии",
                  "Коммутационная панель",
                  "Клиент HTTP",
                  "Эфирная машина",
                ][s.scene]
              }
            </legend>
            <button className="radio-clue" onClick={() => send("inspect")}>
              {inspectLabels[s.scene]}
            </button>
            {s.scene === 0 && (
              <div className="radio-bank">
                {receivers.map((ip) => (
                  <button key={ip} onClick={() => send("tune", ip)}>
                    {ip}
                  </button>
                ))}
              </div>
            )}
            {s.scene === 1 && (
              <div className="radio-bank">
                {ports.map((port) => (
                  <button key={port} onClick={() => send("connect", port)}>
                    TCP {port}
                  </button>
                ))}
              </div>
            )}
            {s.scene === 2 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send(method, path.trim());
                }}
              >
                <label>
                  Метод
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                  >
                    <option>GET</option>
                    <option>HEAD</option>
                  </select>
                </label>
                <label>
                  Путь на студии
                  <input
                    value={path}
                    maxLength={256}
                    onChange={(e) => setPath(e.target.value)}
                    required
                  />
                </label>
                <button>Отправить запрос</button>
              </form>
            )}
            {s.scene === 3 && (
              <>
                <p>
                  Команда <code>cp</code> принимает сначала источник, затем
                  назначение. Собери строку по частям или введи свою. Список
                  доступных команд — <code>help</code>.
                </p>
                <div className="radio-bank">
                  {[
                    "cp",
                    ...(s.fs.cwd === "/home/radio"
                      ? ["inbox/morning.txt", "air/live.txt"]
                      : [
                          "/home/radio/inbox/morning.txt",
                          "/home/radio/air/live.txt",
                        ]),
                  ].map((token) => (
                    <button
                      key={token}
                      onClick={() =>
                        setCommand((old) =>
                          (old + " " + token).trim().slice(0, 256),
                        )
                      }
                    >
                      {token}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send("shell", command.trim());
                  }}
                >
                  <label>
                    Команда · {s.fs.cwd}
                    <input
                      value={command}
                      onChange={(e) => setCommand(e.target.value)}
                      required
                      maxLength={256}
                    />
                  </label>
                  <button>Выполнить</button>
                </form>
              </>
            )}
            {s.output && <pre aria-label="Вывод пульта">{s.output}</pre>}
          </fieldset>
          {s.reply && (
            <p className="radio-reply" role="status">
              <strong>{scene.speaker}:</strong> {s.reply}
            </p>
          )}
          <details>
            <summary>Спросить: как это работает?</summary>
            <p>{scene.concept}</p>
            <a href={scene.source} target="_blank" rel="noreferrer">
              Технический справочник
            </a>
          </details>
        </>
      ) : (
        <section className="radio-desk">
          <h2>Эфирный лист</h2>
          <p>
            Ведущая прочитала текст из <code>air/live.txt</code>:
          </p>
          <blockquote>{s.fs.files["/home/radio/air/live.txt"]}</blockquote>
          <ul>
            {episodes.map((e) => (
              <li key={e.lesson}>{e.concept}</li>
            ))}
          </ul>
          <a className="primary action-link" href="#contracts/relay">
            Принять первый сетевой контракт
          </a>
        </section>
      )}
      {!!saved?.moves.length && (
        <details>
          <summary>Управление репетицией</summary>
          <button onClick={rewind}>Начать сначала</button>
        </details>
      )}
    </article>
  );
}
