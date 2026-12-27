import { useState } from "react";
import { Globe2, RotateCw } from "lucide-react";
import { recording } from "./audit";
import { session, inspectResponse } from "./httpSession";
import type { LabProps } from "./track";

export function Requests({
  step,
  complete,
  replay = false,
}: LabProps & { replay?: boolean }) {
  const [round, change] = useState(0),
    [selected, pick] = useState(-1),
    [tab, open] = useState<"body" | "headers">("headers");
  const [value, set] = useState(""),
    [message, tell] = useState(""),
    [ok, pass] = useState(false);
  const data = replay ? recording() : session(step, round),
    row = data.rows[selected];
  const clear = () => {
    pass(false);
    tell("");
  };
  return (
    <div className="rr-net rx-http">
      <div className="rr-caption">
        <Globe2 /> print.test/desk ·{" "}
        {replay ? "архив запросов" : "учебный браузер"}
      </div>
      <div className="rx-browser">
        <strong>{round ? data.summary : "Кабинет печати"}</strong>
        <button
          className="rr-go"
          disabled={round > 0 && (replay || step === 1)}
          onClick={() => {
            change(round + 1);
            pick(-1);
            set("");
            open("headers");
            clear();
          }}
        >
          {round > 0 && !replay && step !== 1 ? <RotateCw /> : null}
          {data.action}
        </button>
      </div>
      {!round ? (
        <div className="rr-hint">
          Нажми «{data.action}». Ниже появятся запросы вкладки «Сеть».
        </div>
      ) : (
        <>
          <div className="rx-caption">Сеть · запросов {data.rows.length}</div>
          <div className="rx-dev">
            <div>
              {data.rows.map((r, i) => (
                <button
                  type="button"
                  className="rx-request"
                  key={r.path}
                  aria-pressed={i === selected}
                  onClick={() => {
                    pick(i);
                    clear();
                  }}
                >
                  <span>{r.method}</span> <code>{r.path}</code>{" "}
                  <b className={r.status >= 400 ? "rx-bad" : "rx-good"}>
                    {r.status}
                  </b>
                </button>
              ))}
            </div>
            <div className="rx-payload">
              {!row ? (
                <div className="rx-caption">
                  Выбери строку и изучи ответ сервера.
                </div>
              ) : (
                <>
                  <div className="rx-tabs">
                    <button
                      aria-pressed={tab === "headers"}
                      onClick={() => {
                        open("headers");
                        clear();
                      }}
                    >
                      Заголовки
                    </button>
                    <button
                      aria-pressed={tab === "body"}
                      onClick={() => {
                        open("body");
                        clear();
                      }}
                    >
                      Ответ
                    </button>
                  </div>
                  <pre>
                    {tab === "body"
                      ? row.body
                      : Object.entries(row.headers)
                          .map(([k, v]) => k + ": " + v)
                          .join("\n")}
                  </pre>
                </>
              )}
            </div>
          </div>
          <form
            className="rr-form"
            onSubmit={(e) => {
              e.preventDefault();
              const issue = inspectResponse(data, selected, tab, value);
              tell(issue);
              pass(!issue);
              if (!issue) complete();
            }}
          >
            <label>
              {data.label}
              <input
                value={value}
                maxLength={70}
                onChange={(e) => {
                  set(e.target.value);
                  clear();
                }}
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="none"
              />
            </label>
            <button className="rr-go">Проверить</button>
          </form>
          {(ok || message) && (
            <div role="status" className={ok ? "rr-ok" : "rr-hint"}>
              {ok ? data.finding : message}
            </div>
          )}
        </>
      )}
    </div>
  );
}
