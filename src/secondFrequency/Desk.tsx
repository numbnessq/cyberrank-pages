import { eastNote, northNote } from "./guidance";
import { useState } from "react";
import type { Chapter, ConsoleAction, StoryAction } from "./story";

type Act = (action: StoryAction) => Promise<boolean>;
const tools: [ConsoleAction, string][] = [
  ["service", "Имя и путь на панелях"],
  ["roster", "Ведомость"],
  ["hosts", "Читать /etc/hosts"],
  ["dnsNorth", "Разрешить имя · Север"],
  ["dnsEast", "Разрешить имя · Восток"],
  ["httpNorth", "GET · Север"],
  ["httpEast", "GET · Восток"],
  ["noCache", "Повторить запрос к прежнему адресу без кэша"],
];
const hypotheses = [
  ["cache", "Браузер повторно показывает закэшированный текст"],
  ["operator", "Дежурная опубликовала ложное объявление в штатном сервисе"],
  ["override", "Локальная запись ведёт северную панель к резервной машине"],
] as const;

const resolverTools = new Set(["dnsNorth", "dnsEast"]);
const orderedTools = [
  ...tools.filter(([id]) => resolverTools.has(id)),
  ...tools.filter(([id]) => !resolverTools.has(id)),
];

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
  return (
    <div className="sf-desk">
      <p className="sf-kicker">{nick} · Локальный учебный пульт</p>
      {s.evidence.gate && s.evidence.east && !s.fixed && (
        <p className="sf-edition-notes">
          <span>{northNote}</span>
          <span>{eastNote}</span>
        </p>
      )}
      <div className="sf-desk-tools">
        {orderedTools.map(([id, label]) => (
          <button key={id} onClick={() => tool(id)}>
            {label}
          </button>
        ))}
      </div>
      <pre
        className="sf-terminal"
        aria-label="Вывод пульта"
        tabIndex={0}
        role="status"
      >
        {s.output ||
          "Обе панели запрашивают одно имя. Начни с адресов, которые получит каждая панель."}
      </pre>
      {!s.fixed && (
        <>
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
          {s.evidence.httpNorth && s.evidence.httpEast && (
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
        </>
      )}
      <button className="sf-main-button" onClick={() => tool("verify")}>
        Проверить состояние обеих панелей
      </button>
      {s.fixed && (
        <p className="sf-success">
          Ремонт подтверждён. Выйди к северному табло или киоску и посмотри, как
          изменился переход.
        </p>
      )}
    </div>
  );
}
