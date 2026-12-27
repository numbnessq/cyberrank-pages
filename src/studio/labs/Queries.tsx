import { useEffect, useRef, useState } from "react";
import { Database, Play } from "lucide-react";
import type { LabProps } from "./track";
import { events, jobs } from "./track";
import type { SQLResult, Table } from "./sql";
import QueryWorker from "./query.worker?worker&inline";

function Grid({ columns, values }: Table) {
  return (
    <div className="rx-scroll">
      <table>
        <thead>
          <tr>
            {columns.map((col, i) => (
              <th key={i}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {values.slice(0, 24).map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{v ?? "NULL"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {values.length > 24 && (
        <small>Показаны первые 24 строки из {values.length}</small>
      )}
    </div>
  );
}
export function Queries({ step, complete }: LabProps) {
  const [sql, set] = useState(""),
    [result, show] = useState<SQLResult>(),
    [busy, wait] = useState(false),
    [tab, select] = useState("events");
  const ref = useRef<Worker | null>(null),
    timer = useRef(0);
  useEffect(
    () => () => {
      ref.current?.terminate();
      window.clearTimeout(timer.current);
    },
    [],
  );
  const start = () => {
    if (busy || !sql.trim()) return;
    const stop = () => {
      ref.current?.terminate();
      ref.current = null;
      window.clearTimeout(timer.current);
      wait(false);
    };
    const error = () => {
      stop();
      show({
        ok: false,
        message: "Запрос остановлен. Упрости его и запусти снова.",
      });
    };
    wait(true);
    try {
      const w = ref.current ?? new QueryWorker();
      ref.current = w;
      timer.current = window.setTimeout(error, 5000);
      w.onmessage = ({ data }: { data: SQLResult }) => {
        window.clearTimeout(timer.current);
        wait(false);
        show(data);
        if (data.table) select("answer");
        if (data.ok) complete();
      };
      w.onerror = error;
      w.postMessage({ sql, step });
    } catch {
      error();
    }
  };
  return (
    <div className="rr-net rx-sql">
      <div className="rr-caption">
        <Database size={16} /> SQLite · смена до 09:24{" "}
        <span>Только чтение</span>
      </div>
      <div className="rx-tabs">
        {["events", "jobs", "answer"].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            disabled={t === "answer" && !result?.table}
            onClick={() => select(t)}
          >
            {t === "answer" ? "Результат" : t}
          </button>
        ))}
      </div>
      {tab === "events" ? (
        <Grid
          key={tab}
          columns={["time", "job", "state"]}
          values={events.map((r) => [...r])}
        />
      ) : tab === "jobs" ? (
        <Grid
          key={tab}
          columns={["job", "room", "pages"]}
          values={jobs.map((r) => [...r])}
        />
      ) : (
        result?.table && <Grid key={tab} {...result.table} />
      )}
      <div className="rx-edit">
        <textarea
          rows={4}
          aria-label="Запрос SQL"
          maxLength={600}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="none"
          disabled={busy}
          value={sql}
          placeholder="SELECT …"
          onChange={(e) => {
            set(e.target.value);
            if (result) {
              show(undefined);
              if (tab === "answer") select("events");
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              start();
            }
          }}
        />
        <div>
          <small>⌘ / Ctrl + Enter</small>
          <button
            className="rr-go"
            disabled={busy || !sql.trim()}
            onClick={start}
          >
            <Play />
            {busy ? "Выполняется" : "Выполнить"}
          </button>
        </div>
      </div>
      <div role="status" className={result?.ok ? "rr-ok" : "rr-hint"}>
        {result?.message ??
          "Открой таблицы, чтобы посмотреть данные. Затем напиши свой запрос."}
      </div>
    </div>
  );
}
