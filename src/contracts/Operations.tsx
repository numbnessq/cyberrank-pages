import { AlbumDesk, type AlbumProps } from "./AlbumDesk";
import { albumPassed } from "./album";
import { useState } from "react";
import { contracts, type Contract } from "./content";
import { replay, review, type Campaign, type Action } from "./engine";
import { finishes, balance, type Decor } from "./rewards";
import "./operations.css";

type Props = AlbumProps & {
  reset: (id: string) => Promise<void>;
  decor?: Decor;
  equip: (id: string) => Promise<void>;
  campaign: Campaign;
  id?: string;
  act: (id: string, a: Action) => Promise<void>;
};
export function Operations(props: Props) {
  if (props.id === "album") return <AlbumDesk album={props.album} onAlbum={props.onAlbum} />;
  const albumDone = albumPassed(props.album);
  const c = contracts.find((item) => item.id === props.id);
  if (c)
    return (
      <div data-finish={props.decor?.active}>
        <Desk
          key={c.id}
          c={c}
          actions={props.campaign[c.id] ?? []}
          reset={props.reset}
          act={props.act}
        />
      </div>
    );
  const resolved = contracts.filter(
    (m) => replay(m, props.campaign[m.id]).done,
  );
  const count = resolved.length + Number(albumDone);
  return (
    <section className="ops">
      <header>
        <small>Operations Center</small>
        <h1>Дежурная смена</h1>
        <p>Выберите роль и контракт. За закрытие начисляется прогресс. Для OVR нужна отдельная проверка навыка.</p>
      </header>
      <p>
        {count} / {contracts.length + 1} закрыто · Прогресс · {count * 50}{" "}
        XP · {balance(props.campaign, props.decor)} CyberCredits
      </p>
      <a className="dispatch" href="#contracts/album">
        <small>Атакующий · Контракт 01</small>
        <h2>Чужой альбом</h2>
        <p>Проверь, кто видит рисунки до выставки. Собери доказательства и исправь доступ.</p>
        <strong>{albumDone ? "Открыть разбор" : props.album ? "Продолжить" : "Принять контракт"} →</strong>
      </a>
      {contracts.map((m) => (
        <a className="dispatch" key={m.id} href={"#contracts/" + m.id}>
          <small>
            Защитник · {m.district} · Сложность {m.level}/3
          </small>
          <h2>{m.title}</h2>
          <p>{m.dispatch}</p>
          <strong>
            {resolved.includes(m)
              ? "Открыть разбор"
              : props.campaign[m.id]?.length
                ? "Вернуться к делу"
                : "Принять контракт"}{" "}
            →
          </strong>
        </a>
      ))}
      <details>
        <summary>Оформление терминала</summary>
        <button onClick={() => props.equip("")}>Стандартное</button>
        {finishes.map((f) => {
          const owned = props.decor?.owned.includes(f.id);
          return (
            <button
              key={f.id}
              disabled={
                props.decor?.active === f.id ||
                (!owned && balance(props.campaign, props.decor) < f.price)
              }
              onClick={() => props.equip(f.id)}
            >
              {f.name} · {owned ? "В коллекции" : f.price + " CC"}
            </button>
          );
        })}
      </details>
    </section>
  );
}
function Desk({
  c,
  actions,
  act,
  reset,
}: {
  c: Contract;
  actions: Action[];
  act: Props["act"];
  reset: Props["reset"];
}) {
  const s = replay(c, actions);
  const [answers, setAnswers] = useState(c.transfer.fields.map(() => ""));
  const [cmd, setCmd] = useState("");
  const [draft, setDraft] = useState(c.editable ? s.fs.files[c.editable] : "");
  const [note, setNote] = useState(s.note);
  const history = s.done ? review(c, actions) : undefined;
  const send = (kind: Action["kind"], value = "") => act(c.id, { kind, value });
  const commands =
    c.environment === "resolver"
      ? [
          "ip route",
          "getent hosts status.ops.test",
          "curl -I http://status.ops.test/",
        ]
      : [];
  return (
    <article className="ops">
      <a href="#contracts">← Дежурная смена</a>
      <header>
        <small>
          {c.district} / Контракт {c.level}
        </small>
        <h1>{c.title}</h1>
        <p>{c.client}</p>
      </header>
      <p>{c.dispatch}</p>
      <h2>Задача смены</h2>
      <p>{c.goal}</p>
      {s.done ? (
        <section className="panel">
          <h2>Контракт закрыт</h2>
          <p>{c.debrief}</p>
          <p>
            {c.skill} ·{" "}
            {s.hints
              ? `С опорой на подсказки (${s.hints}/5)`
              : "Самостоятельное решение"}{" "}
            · Проверок до зачёта: {s.failures}
          </p>
          <details>
            <summary>Свидетельства и обратная связь</summary>
            <p>Открытые источники: {history?.evidence.join(", ")}.</p>
            {history?.attempts.map((message, i) => (
              <p key={i}>
                Проверка {i + 1}: {message}
              </p>
            ))}
            <p>
              {s.failures || s.hints ? "Для повторения: " : "Закрепите навык: "}
              {c.theory}
            </p>
            <a href={"#labs/" + c.assessment}>Контрольная практика Академии</a>
          </details>
          <p>Прогресс · +50 XP · {c.level * 20} CyberCredits</p>
          <h3>Контроль на новых данных</h3>
          {s.confirmed ? (
            <p>Практический навык подтверждён. Результат учтён в профиле.</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send("transfer", answers.join("\n"));
              }}
            >
              <p>{c.transfer.brief}</p>
              {c.transfer.fields.map(([label], i) => (
                <label key={label}>
                  {label}
                  <input
                    required
                    maxLength={64}
                    value={answers[i]}
                    onChange={(e) =>
                      setAnswers(
                        answers.map((value, j) =>
                          j === i ? e.target.value : value,
                        ),
                      )
                    }
                  />
                </label>
              ))}
              <button>Проверить контрольный случай</button>
              {actions.at(-1)?.kind === "transfer" && (
                <p role="status">{s.text}</p>
              )}
            </form>
          )}
          {s.note && <blockquote>{s.note}</blockquote>}
          <p>
            <a href={"#tree/" + c.lesson}>
              Открыть навык и контрольные испытания Академии
            </a>
          </p>
          <a href="#contracts">К следующим контрактам →</a>
        </section>
      ) : (
        <div className="ops-grid">
          <section>
            <h2>Рабочая станция</h2>
            <small>Локальная браузерная симуляция</small>
            <h3>Файлы смены</h3>
            <div className="filelist">
              {Object.keys(s.fs.files).map((path) => (
                <button key={path} onClick={() => send("read", path)}>
                  {path}
                </button>
              ))}
            </div>
            <h3>Терминал</h3>
            <p>Список команд файловой системы — help.</p>
            {commands.map((command) => (
              <button key={command} onClick={() => send("command", command)}>
                {command}
              </button>
            ))}
            {c.environment === "roles" && (
              <button onClick={() => send("matrix")}>
                Проверить матрицу HTTP
              </button>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (cmd.trim()) {
                  void send("command", cmd);
                  setCmd("");
                }
              }}
            >
              <label>
                {s.fs.cwd} $
                <input
                  aria-label="Команда"
                  value={cmd}
                  maxLength={1024}
                  onChange={(e) => setCmd(e.target.value)}
                  autoComplete="off"
                />
              </label>
              <button>Выполнить</button>
            </form>
            <pre role="status">{s.text || "Консоль готова."}</pre>
            {c.editable && (
              <>
                <label>
                  Редактор · {c.editable}
                  <textarea
                    value={draft}
                    maxLength={4096}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                </label>
                <button onClick={() => send("edit", draft)}>
                  Записать файл
                </button>
              </>
            )}
          </section>
          <aside>
            <h2>Журнал расследования</h2>
            <label>
              Наблюдения
              <textarea
                value={note}
                maxLength={4096}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button onClick={() => send("note", note)}>
              Сохранить заметку
            </button>
            <fieldset>
              <legend>{c.question}</legend>
              {c.reasons.map((r, i) => (
                <label key={r}>
                  <input
                    type="radio"
                    name="reason"
                    checked={s.reason === String(i)}
                    onChange={() => send("reason", String(i))}
                  />
                  {r}
                </label>
              ))}
            </fieldset>
            <button className="primary" onClick={() => send("check")}>
              Сдать контракт
            </button>
            <h3>Локальный наставник</h3>
            {c.hints.slice(0, s.hints).map((h) => (
              <p key={h}>{h}</p>
            ))}
            {s.hints < 5 && (
              <button onClick={() => send("hint")}>
                Подсказка {s.hints + 1}/5
              </button>
            )}
          </aside>
        </div>
      )}
      <details>
        <summary>Досье навыка · {c.skill}</summary>
        <p>Для старта: {c.prerequisite}.</p>
        <p>{c.theory}</p>
        <a href={"#" + c.lesson}>Открыть тему Академии</a> ·{" "}
        <a href={c.reference} target="_blank" rel="noreferrer">
          Первоисточник
        </a>
        {!s.done && actions.length > 0 && (
          <p>
            <button
              onClick={async () => {
                if (
                  window.confirm(
                    "Удалить журнал и правки только этого незавершённого контракта?",
                  )
                ) {
                  await reset(c.id);
                  location.hash = "contracts";
                }
              }}
            >
              Начать этот контракт заново
            </button>
          </p>
        )}
      </details>
    </article>
  );
}
