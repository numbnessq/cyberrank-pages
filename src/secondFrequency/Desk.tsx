import { useState } from "react";
import {
  boothStage,
  boothTask,
  lookup,
  parseBoothCommand,
  readFile,
  request,
} from "./boothLesson";
import { dutySheet, otherHosts, type Panel } from "./network";
import type { Chapter, ConsoleAction, StoryAction } from "./story";
import { displayedIssue } from "./story";

type Act = (action: StoryAction) => Promise<boolean>;
const examples = [lookup, request, readFile];
const hypotheses = [
  ["cache", "Браузер повторно показывает закэшированный текст"],
  ["operator", "Дежурная опубликовала ложное объявление в штатном сервисе"],
  ["override", "Локальная запись ведёт северную панель к резервной машине"],
] as const;

function Mentor({ s }: { s: Chapter }) {
  const [level, setLevel] = useState(0);
  const task = boothTask(s);
  return (
    <section className="sf-desk-mentor" aria-label="Помощь на пульте">
      <button aria-expanded={level > 0} onClick={() => setLevel(level ? 0 : 1)}>
        {level ? "Скрыть подсказку" : "Спросить Даню"}
      </button>
      {level > 0 && (
        <>
          <p>
            <b>Даня</b> {task.hint}
          </p>
          {level === 1 ? (
            <button onClick={() => setLevel(2)}>
              Скажи, что сделать сейчас
            </button>
          ) : (
            <p>{task.exact}</p>
          )}
        </>
      )}
    </section>
  );
}

function CommandLine({
  s,
  nick,
  tool,
  report,
}: {
  s: Chapter;
  nick: string;
  tool: (action: ConsoleAction) => Promise<boolean>;
  report: (value: string) => void;
}) {
  const task = boothTask(s);
  const [panel, setPanel] = useState<Panel>(task.panel ?? "north");
  const [line, setLine] = useState(task.command ?? "");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (busy) return;
    const cmd = line.trim();
    if (cmd === "help") {
      report(
        "Команды учебного пульта:\n" +
          examples.join("\n") +
          "\nЧтение файла доступно на Севере. Для правки используй редактор.",
      );
      return;
    }
    const action = parseBoothCommand(cmd, panel);
    if (!action) {
      report(
        cmd === readFile && panel === "east"
          ? "Файл ремонта находится на Севере. Переключи панель над строкой ввода."
          : "Эта команда или её аргументы не поддерживаются в симуляции. Введи help для списка.",
      );
      return;
    }
    setBusy(true);
    try {
      report("");
      await tool(action);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="sf-desk-cli"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <label>
        Терминал табло{" "}
        <select
          value={panel}
          onChange={(e) => setPanel(e.target.value as Panel)}
        >
          <option value="north">Север</option>
          <option value="east">Восток</option>
        </select>
      </label>
      <label>
        <code>
          {nick}@{panel} $
        </code>
        <input
          aria-label="Команда терминала"
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="off"
          maxLength={240}
          value={line}
          onChange={(e) => setLine(e.target.value)}
          placeholder="help"
        />
      </label>
      <button className="sf-main-button" disabled={busy || !line.trim()}>
        Выполнить
      </button>
      {task.command && (line !== task.command || panel !== task.panel) && (
        <button
          type="button"
          onClick={() => {
            setLine(task.command!);
            setPanel(task.panel!);
          }}
        >
          Подставить команду для этого шага
        </button>
      )}
    </form>
  );
}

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
  const [localOutput, setLocalOutput] = useState("");
  const stage = boothStage(s),
    task = boothTask(s);
  async function tool(action: ConsoleAction, value?: string) {
    setLocalOutput("");
    return act({ kind: "console", action, value });
  }
  const issue = displayedIssue(s, "north");
  const terminal = (
    <CommandLine
      key={stage}
      s={s}
      nick={nick}
      tool={tool}
      report={setLocalOutput}
    />
  );
  return (
    <div className="sf-desk">
      <small>Заявка Веры · локальная симуляция</small>
      <p>
        У северного входа ждут пассажиры: табло показывает старое объявление.
        Верни на Север тот же выпуск, что у открытого восточного входа.
      </p>
      <h3>{task.title}</h3>
      <p>{task.why}</p>
      <Mentor key={"mentor-" + stage} s={s} />
      {task.command && terminal}
      {stage === "edit" && (
        <section className="sf-editor sf-open-editor">
          <label htmlFor="sf-hosts">Файл северной панели · /etc/hosts</label>
          <textarea
            id="sf-hosts"
            spellCheck={false}
            rows={6}
            maxLength={2000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            className="sf-main-button"
            onClick={() => void tool("apply", draft)}
          >
            Сохранить /etc/hosts
          </button>
          <details>
            <summary>Свериться с ведомостью смены</summary>
            <pre>{dutySheet}</pre>
            <p>Записи для локальных служб</p>
            <pre>{otherHosts}</pre>
          </details>
        </section>
      )}
      {stage === "cause" && (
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
          {s.hypothesis && s.hypothesis !== "override" && (
            <p>
              Эта версия не объясняет два разных адреса. Посмотри, что
              определяло адрес Севера до правки.
            </p>
          )}
        </fieldset>
      )}
      {stage === "verify" && (
        <button className="sf-main-button" onClick={() => void tool("verify")}>
          Проверить состояние обеих панелей
        </button>
      )}
      {s.output || localOutput ? (
        <pre className="sf-terminal" aria-label="Вывод пульта" role="status">
          {localOutput || s.output}
        </pre>
      ) : null}
      {s.fixed && (
        <p className="sf-success">
          Ремонт подтверждён: до ремонта Север получал 214, после проверки обе
          панели получают 218.
        </p>
      )}
      {(s.evidence.dnsNorth || s.evidence.dnsEast) && (
        <div className="sf-channels" aria-label="Последние наблюдения">
          {(["north", "east"] as const).map((panel) => {
            const dns =
              s.channels?.[panel]?.dns ??
              s.evidence[panel === "north" ? "dnsNorth" : "dnsEast"];
            const http =
              s.channels?.[panel]?.http ??
              s.evidence[panel === "north" ? "httpNorth" : "httpEast"];
            return (
              <section className="sf-channel" key={panel}>
                <h3>{panel === "north" ? "Север" : "Восток"}</h3>
                <code>
                  {dns?.split("\n")[1]?.split(/\s/)[0] || "Адрес не проверен"}
                </code>
                <p>
                  {http
                    ? "Выпуск " +
                      (http.match(/X-Edition: (\d+)/)?.[1] ?? "не получен")
                    : "Документ не запрошен"}
                </p>
              </section>
            );
          })}
        </div>
      )}
      <details className="sf-editor">
        <summary>Дополнительные инструменты</summary>
        {!task.command && terminal}
        <div className="sf-row">
          <button onClick={() => void tool("roster")}>Ведомость</button>
          <button onClick={() => void tool("noCache")}>
            Повторить запрос к прежнему адресу без кэша
          </button>
        </div>
        <section className="sf-board">
          <small>Северное табло · выпуск {issue?.number ?? "—"}</small>
          <p>{issue?.text}</p>
          {!s.fixed && (
            <button onClick={() => void tool("manual")}>
              Поставить актуальный текст вручную
            </button>
          )}
          <button onClick={() => void tool("httpNorth")}>
            Обновить из источника
          </button>
          {s.manual && <p>Ручная подмена действует до обновления.</p>}
          {s.manualReverted && !s.fixed && issue?.number === 214 && (
            <p>После обновления вернулся выпуск 214.</p>
          )}
        </section>
      </details>
    </div>
  );
}
