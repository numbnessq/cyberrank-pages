import { evidence } from "./scoring";
import { useCatalog } from "./Catalog";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  MiniMap,
  Controls,
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import {
  Braces,
  Cpu,
  Globe,
  Network,
  Radar,
  Shield,
  Check,
  ChevronRight,
  Clock3,
  Compass,
  LockKeyhole,
  Scan,
  Search,
} from "lucide-react";
import "@xyflow/react/dist/style.css";
import { tracks, type Lesson, type Track } from "./course";
import { colors, directions } from "./directions";
import { available, type Profile } from "./model";
import { layout, createTopics, title } from "./atlas";
import { orientationReport } from "./orientation";
import "./tree.css";
type GraphNode = Node<
  {
    title: string;
    kind: string;
    color: string;
    track: Track;
    state: string;
    detail: boolean;
    active: boolean;
    suggestedSkip: boolean;
  },
  "orb"
>;
function Orb({ data: d }: NodeProps<GraphNode>) {
  const BranchIcon =
    {
      NET: Network,
      SYS: Cpu,
      WEB: Globe,
      OFF: Radar,
      DEF: Shield,
      DEV: Braces,
    }[d.track] || Compass;
  const State =
    d.state === "Пройдено"
      ? Check
      : d.state === "Доступно"
        ? ChevronRight
        : d.state === "Закрыто"
          ? LockKeyhole
          : Clock3;
  return (
    <div
      className={[
        "orb",
        d.kind,
        d.detail ? "detail" : "",
        d.active ? "chosen" : "",
        d.suggestedSkip ? "suggested-skip" : "",
        d.state === "Пройдено"
          ? "earned"
          : d.state === "Доступно"
            ? "open"
            : "",
      ].join(" ")}
      style={{ "--orb": d.color } as CSSProperties}
    >
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />
      {d.kind === "root" ? (
        <img src="./pearl.webp" alt="" />
      ) : d.kind === "track" ? (
        <BranchIcon />
      ) : (
        <State />
      )}
      <span>
        {!d.detail && d.kind === "topic" && d.title.includes("DNS")
          ? "DNS"
          : !d.detail &&
              d.kind === "topic" &&
              d.title.includes("TCP-соединения")
            ? "TCP"
            : d.title}
      </span>
    </div>
  );
}
const nodeTypes = { orb: Orb };
function Atlas({ p, start, target }: { p: Profile; start: (l: Lesson) => void; target?: string }) {
  const [filter, setFilter] = useState(""),
    [q, setQ] = useState(""),
    [sel, select] = useState(target ?? "root"),
    [focus, setFocus] = useState<{ id: string } | null>(null);
  const catalog = useCatalog();
  const topics = useMemo(() => createTopics(catalog.filter(({ id }) => !id.startsWith("elective-"))), [catalog]);
  const flow = useReactFlow();
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width:550px)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(max-width:550px)");
    const sync = () => setNarrow(media.matches);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  const positions = useMemo(() => {
    const coords = layout(filter, topics);
    if (narrow && !filter) for (const n of topics) coords.delete(n.id);
    return coords;
  }, [filter, narrow, topics]);
  const detail = !!filter,
    topic = topics.find((n) => n.id === sel),
    track =
      topic?.track ||
      (directions.includes(sel as Track) ? (sel as Track) : undefined);
  const state = (id: string) => {
    const n = topics.find((x) => x.id === id);
    return !n?.lesson
      ? "Скоро"
      : p.completed.includes(id)
        ? "Пройдено"
        : available(n.lesson.requires, p)
          ? "Доступно"
          : "Закрыто";
  };
  const suggested = new Set(orientationReport(p.orientation)
    .filter(({ level, startAt }) => level === "confident" && !p.completed.includes(startAt))
    .map(({ startAt }) => startAt));
  const nodes: GraphNode[] = Array.from(positions, ([id, position]) => {
    const n = topics.find((k) => k.id === id),
      t = n?.track || (id as Track);
    return {
      id,
      position,
      type: "orb",
      ariaLabel: title(id, topics) + (suggested.has(id) ? ". Пропущено по тесту" : ""),
      data: {
        title:
          narrow && !detail && directions.includes(id as Track)
            ? id
            : title(id, topics),
        track: t,
        color: colors[t] || "#9b3753",
        state: state(id),
        detail,
        active: sel === id,
        suggestedSkip: suggested.has(id),
        kind: n ? "topic" : id === "root" ? "root" : "track",
      },
    };
  });
  const links = nodes.flatMap((n) => {
    const t = topics.find((k) => k.id === n.id);
    const source = t ? (positions.has(t.parent) ? t.parent : t.track) : "root";
    if (source === n.id || !positions.has(source)) return [];
    return [
      {
        id: source + "-" + n.id,
        source,
        target: n.id,
        type: "straight",
        style: {
          stroke: n.data.color,
          strokeWidth: n.data.kind === "track" ? 2.8 : 1.8,
          opacity: t?.lesson?.requires?.length ? 0.85 : 0.62,
        },
      },
    ];
  });
  const edges = [
    ...links,
    ...(!filter && !narrow
      ? topics
          .filter((n) =>
            topics.some((k) => k.id === n.parent && k.track !== n.track),
          )
          .map((n) => ({
            id: n.track + "-membership-" + n.id,
            source: n.track,
            target: n.id,
            type: "straight",
            style: {
              stroke: colors[n.track],
              strokeDasharray: "5 5",
              opacity: 0.6,
            },
          }))
      : []),
  ];
  useEffect(() => {
    const timer = setTimeout(() => {
      if (focus && positions.has(focus.id)) {
        const pos = positions.get(focus.id)!;
        void flow.setCenter(pos.x, pos.y, {
          zoom: 1.05,
          duration: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? 0
            : 180,
        });
      } else
        void flow.fitView({
          padding: 0.16,
          maxZoom: 1,
          duration: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? 0
            : 120,
        });
    }, 70);
    return () => clearTimeout(timer);
  }, [positions, focus, flow]);
  const matches = q.trim()
    ? topics.filter(
        (n) =>
          (!filter || n.track === filter) &&
          n.title.toLowerCase().includes(q.trim().toLowerCase()),
      )
    : [];
  function pickSearch(id: string) {
    const n = topics.find((x) => x.id === id)!;
    setFilter(n.track);
    select(id);
    setFocus({ id });
    setQ("");
  }
  const status = topic ? state(sel) : "";
  return (
    <>
      <h1>Дерево навыков</h1>
      <div className="atlas-tools">
        <label>
          <Search size={16} />
          <input
            aria-label="Поиск"
            value={q}
            placeholder="Найти навык"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) pickSearch(matches[0].id);
            }}
          />
        </label>
        <select
          aria-label="Направление"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            select(e.target.value || "root");
            setFocus(null);
            setQ("");
          }}
        >
          <option value="">Глобальная карта</option>
          {directions.map((t) => (
            <option key={t} value={t}>
              {tracks[t]}
            </option>
          ))}
        </select>
        {q && (
          <div className="atlas-results">
            {matches.length
              ? matches.map((n) => (
                  <button key={n.id} onClick={() => pickSearch(n.id)}>
                    {n.title} <small>{n.track}</small>
                  </button>
                ))
              : "Совпадений нет"}
          </div>
        )}
      </div>
      <div className="atlas-shell">
        <div
          className="atlas-canvas"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              const id = (e.target as HTMLElement).closest<HTMLElement>(
                ".react-flow__node",
              )?.dataset.id;
              if (id) {
                e.preventDefault();
                select(id);
              }
            }
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            nodeOrigin={[0.5, 0.5]}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={true}
            minZoom={0.18}
            maxZoom={2.5}
            fitView
            onNodeClick={(_, n) => {
              select(n.id);
            }}
            proOptions={{ hideAttribution: false }}
          >
            <Background gap={24} color="#dbbcc3" />
            <MiniMap
              style={{ width: 128, height: 84 }}
              maskColor="#f6e1e480"
              pannable
              zoomable
              ariaLabel="Мини-карта"
              nodeColor={(n) => (n as GraphNode).data.color}
            />
            <Controls showInteractive={false} />
          </ReactFlow>
          <span className="map-corner">
            {filter ? tracks[filter as Track] : "Атлас компетенций"}
          </span>
        </div>
        <aside className="inspector">
          <Scan size={24} />
          <small>
            {topic ? "Навык" : track ? "Направление" : "Центральный узел"}
          </small>
          <h2>{sel === "root" ? p.name || "Рекрут" : title(sel, topics)}</h2>
          {topic ? (
            <>
              <b className="signal">{status}</b>
              {suggested.has(sel) && <small className="tree-optional">Пропущено по тесту</small>}
              {topic.lesson &&
                p.completed.includes(sel) &&
                !sel.startsWith("private-") && (
                  <small>
                    Владение навыком · {evidence(p, sel).mastery} / 99
                  </small>
                )}
              <p>
                {topic.lesson?.intro ||
                  "Учебный модуль для этой темы готовится."}
              </p>
              {suggested.has(sel) && topic.lesson && (
                <details>
                  <summary>Прочитать учебный пример</summary>
                  <p>{topic.lesson.example}</p>
                </details>
              )}
              {topic.parent !== topic.track && (
                <p>
                  Связанный навык
                  <br />
                  <b>{title(topic.parent, topics)}</b>
                </p>
              )}
              {topic.lesson && (
                <button
                  className="primary"
                  disabled={status === "Закрыто"}
                  onClick={() => start(topic.lesson!)}
                >
                  {status === "Пройдено"
                    ? "Повторить"
                    : status === "Закрыто"
                      ? "Занятие закрыто"
                      : "Начать занятие"}
                </button>
              )}
            </>
          ) : track ? (
            <>
              <p>
                {topics.filter((n) => n.track === track).length} тем в
                направлении. Выберите узел для просмотра содержания.
              </p>
              {filter !== track && (
                <button
                  onClick={() => {
                    setFilter(track);
                    setFocus(null);
                  }}
                >
                  Открыть ветку
                </button>
              )}
            </>
          ) : (
            <p>
              Шесть направлений развития. Выберите ветку для детализации или
              найдите тему по названию.
            </p>
          )}
          <div className="map-legend">
            {[
              [ChevronRight, "Доступно"],
              [LockKeyhole, "Закрыто"],
              [Check, "Пройдено"],
              [Clock3, "Скоро"],
            ].map(([I, label]) => {
              const Icon = I as typeof Check;
              return (
                <span key={String(label)}>
                  <Icon size={14} />
                  {String(label)}
                </span>
              );
            })}
          </div>
        </aside>
      </div>
    </>
  );
}
export function SkillTree(props: { p: Profile; start: (l: Lesson) => void; target?: string }) {
  return (
    <ReactFlowProvider>
      <Atlas {...props} />
    </ReactFlowProvider>
  );
}
