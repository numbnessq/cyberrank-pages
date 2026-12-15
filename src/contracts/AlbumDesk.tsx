import { useState } from "react";
import {
  albumPassed,
  checkRule,
  provesLeak,
  readCard,
  rules,
  samples,
  type Album,
  type AlbumAction,
  type Rule,
} from "./album";

export type AlbumProps = {
  album?: Album;
  onAlbum: (action: AlbumAction) => Promise<void>;
};

const loopback =
  location.hostname === "127.0.0.1" && location.protocol === "http:";

async function verify(action: AlbumAction) {
  if (!loopback || action.kind === "mark") return;
  const path =
    action.kind === "read" ? "read/" + action.sample : "check/" + action.rule;
  const expected =
    action.kind === "read" ? readCard(action.sample) : checkRule(action.rule);
  const response = await fetch("/__album/" + path, {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(6000),
  });
  if (
    !response.ok ||
    JSON.stringify(await response.json()) !== JSON.stringify(expected)
  )
    throw Error("Стенд не подтвердил результат.");
}

export function AlbumDesk({ album = { reads: [] }, onAlbum }: AlbumProps) {
  const [reader, setReader] = useState("0");
  const [card, setCard] = useState("0");
  const [rule, setRule] = useState<Rule | "">(album.rule ?? "");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const passed = albumPassed(album);
  const sample = samples.find((s) => s === reader + card);
  const report = album.rule && checkRule(album.rule);
  async function send(action: AlbumAction) {
    if (busy) return;
    if (action.kind === "mark" && !provesLeak(album.reads, action.sample)) {
      setFeedback(
        "Нужны два ответа от имени одного участника. Отметь тот, где он видит чужой рисунок.",
      );
      return;
    }
    setBusy(true);
    setFeedback("");
    try {
      await verify(action);
      await onAlbum(action);
    } catch {
      setFeedback(
        "Ответ стенда не получен. Запусти npm run dev в папке проекта и открой адрес 127.0.0.1 из терминала.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="ops album">
      <a href="#contracts">← Все контракты</a>
      <header>
        <small>
          Атакующий · 01 ·{" "}
          {loopback ? "Стенд " + location.host : "Тренажёр в браузере"}
        </small>
        <h1>Чужой альбом</h1>
        <p>
          Лиса и Кот рисуют открытки к выставке. До открытия каждый может видеть
          только свои работы. У Лисы рисунок №1, у Кота №2. Выясни, соблюдает ли
          альбом это правило.
        </p>
      </header>
      {!loopback && (
        <p>
          Здесь запросы моделируются в браузере. Для HTTP-стенда запусти{" "}
          <code>npm run dev</code> в папке проекта и открой{" "}
          <code>http://127.0.0.1:5173/#contracts/album</code>.
        </p>
      )}
      <div className="ops-grid">
        <section>
          <h2>1. Собери доказательства</h2>
          <p>
            Сравни ответы на запросы своего и чужого рисунка. Код 200 означает,
            что рисунок открыт. Код 404 скрывает чужие и отсутствующие работы.
          </p>
          {!album.finding && (
            <>
              <div className="album-controls">
                <label>
                  Участник
                  <select
                    value={reader}
                    onChange={(e) => {
                      setReader(e.target.value);
                      if (e.target.value === "2" && card === "2") setCard("0");
                    }}
                  >
                    <option value="0">Лиса</option>
                    <option value="1">Кот</option>
                    <option value="2">Гость</option>
                  </select>
                </label>
                <label>
                  Рисунок
                  <select
                    value={card}
                    onChange={(e) => setCard(e.target.value)}
                  >
                    <option value="0">№1 · Лиса</option>
                    <option value="1">№2 · Кот</option>
                    {reader !== "2" && <option value="2">№3 · пусто</option>}
                  </select>
                </label>
              </div>
              <button
                className="primary"
                disabled={busy || !sample || album.reads.includes(sample)}
                onClick={() => sample && send({ kind: "read", sample })}
              >
                {sample && album.reads.includes(sample)
                  ? "Уже в журнале"
                  : "Отправить запрос"}
              </button>
            </>
          )}
          <h3>Журнал до исправления</h3>
          {!album.reads.length && <p>Здесь появятся ответы альбома.</p>}
          {album.reads.map((s) => {
            const row = readCard(s);
            return (
              <div className="album-row" key={s}>
                <div>
                  <b>
                    {row.reader} → №{row.id}
                  </b>{" "}
                  · {row.status} · {row.content}
                </div>
                <small>Владелец · {row.owner}</small>
                {album.rule && (
                  <div>
                    После правки · {readCard(s, album.rule).status} ·{" "}
                    {readCard(s, album.rule).content}
                  </div>
                )}
                {!album.finding && (
                  <button
                    disabled={busy}
                    onClick={() => send({ kind: "mark", sample: s })}
                  >
                    Отметить нарушение
                  </button>
                )}
                {album.finding === s && (
                  <strong>Доступ к чужой работе подтверждён</strong>
                )}
              </div>
            );
          })}
        </section>
        <section>
          <h2>2. Исправь доступ</h2>
          {!album.finding ? (
            <p>
              Сначала отметь в журнале ответ, который нарушает правило выставки.
            </p>
          ) : (
            <>
              <p>
                Это IDOR — доступ к чужому объекту по его номеру. Альбом
                проверял вход, но не проверял владельца рисунка. Теперь задай
                правило для каждого запроса.
              </p>
              {!passed && (
                <>
                  <label>
                    Кто может открыть рисунок?
                    <select
                      value={rule}
                      onChange={(e) => setRule(e.target.value as Rule | "")}
                    >
                      <option value="">Выбери правило</option>
                      {Object.entries(rules).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    disabled={!rule || busy}
                    className="primary"
                    onClick={() => rule && send({ kind: "fix", rule })}
                  >
                    Применить и проверить
                  </button>
                </>
              )}
              {report && album.rule && (
                <div role="status">
                  <h3>{passed ? "Контракт закрыт" : "Проверка не пройдена"}</h3>
                  <p>Проверенное правило · {rules[album.rule]}</p>
                  {report.map((r) => (
                    <div key={r.reader + r.id} className="album-test">
                      <span>
                        {r.reader} → №{r.id}
                      </span>
                      <b>
                        {r.status} {r.passed ? "✓" : "· нужен " + r.expected}
                      </b>
                    </div>
                  ))}
                  {passed && (
                    <>
                      <p>
                        Прогресс · +50 XP. Проверены оба владельца, чужие
                        работы, гость и пустые места. Практика по контролю
                        доступа зачтена.
                      </p>
                      <a href="#pentest">К маршруту пентеста →</a>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
      {feedback && <p role="alert">{feedback}</p>}
    </article>
  );
}
