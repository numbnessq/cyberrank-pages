import { StoryInvite } from "./secondFrequency/SecondFrequency";
import { policyLabs } from "./policyLabs";
import { careerCases } from "./careers";
import { cases } from "./casework";
import { inputLabs } from "./inputLabs";
import { reviewLabs } from "./reviewLabs";
import { linuxLabs } from "./linuxLab";
import { useCatalog } from "./Catalog";
import { ArrowRight, BookOpen, Flag } from "lucide-react";
import { baseLessons as core, tracks, upcoming, type Lesson } from "./course";
import { directions, colors } from "./directions";
import { ratings, available, type Profile } from "./model";
import { ProfileCard } from "./ProfileCard";
import { BroadcastInvite } from "./firstShift/BroadcastDesk";
import { FirstWinBanner } from "./FirstWin";
import { OrientationInvitation } from "./OrientationView";
export function RadarChart({ p }: { p: Profile }) {
  const r = ratings(p),
    pt = (i: number, s: number) => [
      110 + Math.sin((i * Math.PI) / 3) * s,
      100 - Math.cos((i * Math.PI) / 3) * s,
    ];
  const ring = (s: number) =>
    directions.map((_, i) => pt(i, s).join(",")).join(" ");
  return (
    <svg
      className="radar"
      viewBox="0 0 220 200"
      role="img"
      aria-label={
        "Радар характеристик. " +
        directions.map((t) => tracks[t] + " " + r.values[t]).join(", ")
      }
    >
      {[20, 40, 60, 75].map((s) => (
        <polygon key={s} points={ring(s)} fill="none" stroke="#535859" />
      ))}
      {directions.map((t, i) => {
        const [x, y] = pt(i, 75),
          [lx, ly] = pt(i, 94);
        return (
          <g key={t}>
            <line x1="110" y1="100" x2={x} y2={y} stroke="#474b49" />
            <text x={lx} y={ly + 4} fill={colors[t]} textAnchor="middle">
              {t}
            </text>
          </g>
        );
      })}
      <polygon
        points={directions
          .map((t, i) => pt(i, (75 * r.values[t]) / 99).join(","))
          .join(" ")}
        fill="#cd9c6e88"
        stroke="#efb071"
        strokeWidth="2"
      />
      <circle cx="110" cy="100" r="2.5" fill="#efb071" />
    </svg>
  );
}
export function Records({ p }: { p: Profile }) {
  const lessons = useCatalog();
  const recent = p.activity || [];
  const history = recent.length
    ? recent
        .filter((a, i) => i === 0 || a.ovr !== recent[i - 1].ovr || a.ratingVersion !== recent[i - 1].ratingVersion)
        .map((a) => ({ title: a.subject, ovr: a.ovr, historical: a.ratingVersion !== 3 }))
    : p.completed.map((id, i) => ({
        title: lessons.find((l) => l.id === id)?.title,
        ovr: ratings({
          ...p,
          completed: p.completed.slice(0, i + 1),
          reviews: undefined,
          labBadges: undefined,
        }).ovr,
          historical: false,
      }));
  return (
    <div className="ledger">
      <section>
        <h2>История OVR</h2>
        {history.length ? (
          <ol>
            {history.map((h, i) => (
              <li key={i}>
                {h.title} <b>{h.ovr} OVR</b>{h.historical && <small> · прежняя формула</small>}
              </li>
            ))}
          </ol>
        ) : (
          <p>Первая точка появится после сданного экзамена.</p>
        )}
      </section>
      <section>
        <h2>Недавние достижения</h2>
        {p.completed.length ? (
          <p>
            <b>Первый подтверждённый навык</b>
            <br />
            {lessons.find((l) => l.id === p.completed[0])?.title}
          </p>
        ) : (
          <p>Завершите первое занятие, чтобы получить достижение.</p>
        )}
      </section>
      <section>
        <h2>Практика и экзамены</h2>
        <p>
          Подтверждено тем{" "}
          <b>
            {p.completed.length} / {lessons.length}
          </b>
        </p>
        <p>
          Лабораторий пройдено{" "}
          <b>
            {p.labBadges?.length || 0} /{" "}
            {linuxLabs.length + inputLabs.length + reviewLabs.length + cases.length + careerCases.length + policyLabs.length}
          </b>
        </p>
      </section>
      <section>
        <h2>Освоенные инструменты</h2>
        <p>
          {p.labBadges?.includes("linux-file-preservation")
            ? "Linux CLI · копирование и проверка файлов"
            : "Пока нет подтверждений владения инструментами. Пройдите практикум Linux CLI, чтобы добавить первый инструмент."}
        </p>
      </section>
    </div>
  );
}
export function Dashboard({
  p,
  edit,
  start,
  skipOrientation,
}: {
  p: Profile;
  edit: () => void;
  start: (l: Lesson) => void;
  skipOrientation: () => Promise<void>;
}) {
  const lessons = useCatalog();
  const r = ratings(p),
    recommended = lessons.filter(
      (l) => !p.completed.includes(l.id) && available(l.requires, p),
    ),
    next = recommended[0];
  return (
    <>
      <h1>Центр подготовки</h1>
      <StoryInvite stories={p.stories}/>
      <BroadcastInvite saved={p.broadcast}/>
      {!p.engagement?.firstWin && <FirstWinBanner />}
      {!p.name && !p.orientation?.skipped && p.orientation?.run?.finishedAt === undefined &&
        <OrientationInvitation state={p.orientation} skip={skipOrientation} />}
      <a className="primary action-link" href="#contracts">Дежурная смена · контракты</a>
      <nav className="training-shortcuts" aria-label="Быстрые задания">
        <a className="primary action-link" href="#academy/rooms">Открыть учебные комнаты</a>
        <a className="action-link" href="#daily">Ежедневный вызов</a>
        <a className="action-link" href="#policy-studio">Пульт доступа к архиву</a>
        <a className="action-link" href="#tree">Карта навыков</a>
      </nav>
      <div className="command-grid">
        <ProfileCard p={p} edit={edit} />
        <div className="mission-stack">
          <section className="mission">
            <small>
              <Flag size={15} /> Учебная миссия
            </small>
            <h2>{next?.title || "Маршрут завершён"}</h2>
            <p>
              {next
                ? next.intro.split(". ")[0] + "."
                : "Все вводные экзамены пройдены."}
            </p>
            {next ? (
              <>
                <b className="reward">
                  Награда · +
                  {ratings({ ...p, completed: [...p.completed, next.id] }).xp -
                    r.xp}{" "}
                  XP
                </b>
                <button className="primary" onClick={() => start(next)}>
                  Начать занятие <ArrowRight size={16} />
                </button>
              </>
            ) : (
              <a href="#tree">Открыть карту</a>
            )}
          </section>
          {lessons.some((l) => !p.completed.includes(l.id)) && (
            <a className="test-entry" href="#exams">
              Уже знакомы с темой? Пройти входной тест →
            </a>
          )}
          <section className="experience">
            <b>Уровень {r.level}</b>
            <small>{r.xp % 100} / 100 XP</small>
            <progress
              value={r.xp % 100}
              max={100}
              aria-label="Опыт до следующего уровня"
            />
          </section>
        </div>
      </div>
      <section className="competencies">
        <div>
          <h2>Профиль компетенций</h2>
          <RadarChart p={p} />
        </div>
        <div className="coverage">
          {directions.map((t) => {
            const confirmed = core.filter(
                (l) => l.track === t && p.completed.includes(l.id),
              ).length,
              total =
                core.filter((l) => l.track === t).length + upcoming[t].length;
            return (
              <div key={t}>
                <span>{tracks[t]}</span>
                <progress
                  value={confirmed}
                  max={total}
                  aria-label={tracks[t]}
                />
                <small>
                  {confirmed} / {total}
                </small>
              </div>
            );
          })}
        </div>
      </section>
      <section className="recommend">
        <h2>Рекомендуемые навыки</h2>
        {recommended.length ? (
          recommended.map((l) => (
            <button key={l.id} onClick={() => start(l)}>
              <BookOpen size={16} /> {l.title}
            </button>
          ))
        ) : (
          <p>Все доступные занятия пройдены.</p>
        )}
      </section>
      <Records p={p} />
    </>
  );
}
