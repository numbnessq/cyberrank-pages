import { eastNote, northNote } from "./guidance";
import { useState } from "react";
import type { Chapter, ConsoleAction, StoryAction } from "./story";
import { displayedIssue } from "./story";

type Act = (action: StoryAction) => Promise<boolean>;
const tools: [ConsoleAction, string][] = [
  ["service", "Имя и путь на панелях"],
  ["roster", "Ведомость"],
  ["hosts", "Читать /etc/hosts"],
  ["noCache", "Повторить запрос к прежнему адресу без кэша"],
];
const hypotheses = [
  ["cache", "Браузер повторно показывает закэшированный текст"],
  ["operator", "Дежурная опубликовала ложное объявление в штатном сервисе"],
  ["override", "Локальная запись ведёт северную панель к резервной машине"],
] as const;

const receivers = [
  ["north", "Север", "dnsNorth", "httpNorth"],
  ["east", "Восток", "dnsEast", "httpEast"],
] as const;

export function Desk({
  chapter: s,
  nick,
  act,
}: {
  chapter: Chapter;
  nick: string;
  act: Act;
}) {
  const [draft, setDraft] = useState(s.hosts);
  const tool = (action: ConsoleAction, value?: string) =>
    void act({ kind: "console", action, value });
  const issue = displayedIssue(s, "north");
  return (
    <div className="sf-desk">
      <p className="sf-kicker">{nick} · Локальный учебный пульт</p>
      {s.evidence.gate && s.evidence.east && !s.fixed && (
        <p className="sf-edition-notes">
          <span>{northNote}</span>
          <span>{eastNote}</span>
        </p>
      )}
      <p>
        Панели получают разный текст от одной машины или обращаются к разным
        машинам?
      </p>
      <div className="sf-channels">
        {receivers.map(([panel, title, dnsAction, httpAction]) => {
          const dns = s.channels?.[panel]?.dns ?? s.evidence[dnsAction];
          const http = s.channels?.[panel]?.http ?? s.evidence[httpAction];
          const address = dns
            ?.split("\n")[1]
            ?.match(/^\d+\.\d+\.\d+\.\d+/)?.[0];
          const edition = http?.match(/X-Edition: (\d+)/)?.[1];
          const time = http?.match(/X-Published: ([\d:]+)/)?.[1];
          return (
            <section className="sf-channel" aria-label={title} key={panel}>
              <h3>{title}</h3>
              <button onClick={() => tool(dnsAction)}>
                Узнать адрес сервиса
              </button>
              {dns && (
                <small>
                  <code>{dns.split("\n")[0]}</code>
                </small>
              )}
              <p>
                Адрес:{" "}
                <code>
                  {address ?? (dns ? "имя не найдено" : "ещё не проверен")}
                </code>
              </p>
              <button onClick={() => tool(httpAction)}>GET · {title}</button>
              {http && (
                <p>
                  {edition
                    ? `200 OK · выпуск ${edition} · ${time}`
                    : "Узел недоступен"}
                </p>
              )}
              {(dns || http) && (
                <details>
                  <summary>Команды и полный ответ</summary>
                  {dns && <pre>{dns}</pre>}
                  {http && <pre>{http}</pre>}
                </details>
              )}
            </section>
          );
        })}
      </div>
      <section className="sf-board" aria-label="Предпросмотр северного табло">
        <small>Северное табло · выпуск {issue?.number ?? "—"}</small>
        <b>{issue?.text ?? "Связь с источником потеряна"}</b>
        {s.manual && <p>Ручная подмена действует до обновления.</p>}
        <button onClick={() => tool("httpNorth")}>Обновить из источника</button>
        {s.manualReverted && !s.fixed && issue?.number === 214 && (
          <p>После обновления вернулся выпуск 214.</p>
        )}
      </section>
      <details className="sf-editor">
        <summary>Ящик инструментов</summary>
        <div className="sf-desk-tools">
          {tools.map(([id, label]) => (
            <button key={id} onClick={() => tool(id)}>
              {label}
            </button>
          ))}
        </div>
        {!s.fixed && (
          <details className="sf-editor">
            <summary>Редактор северной панели</summary>
            <label htmlFor="sf-hosts">/etc/hosts</label>
            <textarea
              id="sf-hosts"
              spellCheck={false}
              rows={5}
              maxLength={2000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <div className="sf-row">
              <button onClick={() => tool("apply", draft)}>
                Сохранить /etc/hosts
              </button>
              <button onClick={() => tool("manual")}>
                Поставить актуальный текст вручную
              </button>
            </div>
            {s.manual && (
              <p>
                Панель временно показывает верный текст. Запросите её источник
                снова, чтобы увидеть результат следующего обновления.
              </p>
            )}
          </details>
        )}
      </details>
      <pre
        className="sf-terminal"
        aria-label="Вывод пульта"
        tabIndex={0}
        role="status"
      >
        {s.output || "Выбери действие на одном из каналов."}
      </pre>
      {!s.fixed && s.evidence.httpNorth && s.evidence.httpEast && (
        <fieldset className="sf-reason">
          <legend>Причина расхождения</legend>
          {hypotheses.map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="sf-reason"
                checked={s.hypothesis === value}
                onChange={() => void act({ kind: "hypothesis", value })}
              />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      <button className="sf-main-button" onClick={() => tool("verify")}>
        Проверить состояние обеих панелей
      </button>
      {s.fixed && (
        <section aria-label="До и после ремонта">
          <p>До · Север 214 · Восток 218</p>
          <p>После · Север 218 · Восток 218</p>
          <p className="sf-success">
            Ремонт подтверждён. Выйди к северному табло или киоску и посмотри,
            как изменился переход.
          </p>
        </section>
      )}
    </div>
  );
}
