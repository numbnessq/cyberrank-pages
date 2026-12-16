import { useState, useRef, useEffect } from "react";
import {
  Award,
  Book,
  BookOpen,
  ChartNoAxesCombined,
  Compass,
  FileUp,
  Flag,
  FlaskConical,
  GraduationCap,
  Layers,
  Menu,
  ChevronDown,
  Settings,
  ShieldCheck,
  UserRound,
  Waypoints,
} from "lucide-react";
export const pages = [
  ["studio", "Программа курса", Compass],
  ["home", "Центр подготовки", Layers],
  ["contracts", "Контракты", Flag],
  ["character", "Мой персонаж", UserRound],
  ["tree", "Дерево навыков", Waypoints],
  ["academy", "Академия", BookOpen],
  ["labs", "Лаборатории", FlaskConical],
  ["ctf", "Тренировка CTF", Flag],
  ["exams", "Экзамены", GraduationCap],
  ["challenges", "Испытания", Flag],
  ["attack", "MITRE ATT&CK", Waypoints],
  ["knowledge", "База знаний", Book],
  ["achievements", "Достижения", Award],
  ["stats", "Статистика", ChartNoAxesCombined],
  ["specialties", "Специализации", ShieldCheck],
  ["import", "Импорт материалов", FileUp],
  ["settings", "Настройки", Settings],
] as const;
import { ratings, type Profile } from "./model";
export function SideNav({ page, p }: { page: string; p: Profile }) {
  const [open, setOpen] = useState(false);
  const selected = useRef<HTMLAnchorElement>(null);
  const bar = useRef<HTMLElement>(null);
  const r = ratings(p);
  useEffect(() => {
    const item = selected.current;
    if (item && bar.current)
      bar.current.scrollLeft =
        item.offsetLeft - bar.current.clientWidth / 2 + item.clientWidth / 2;
  }, [page, open]);
  return (
    <div
      className="garden-nav"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div className="garden-mast">
        <a className="wordmark" href="#studio" aria-label="CyberRank">
          <span className="sakura-symbol" aria-hidden="true">
            ✿
          </span>
          CyberRank
        </a>
        <a href="#studio" className="mast-link">
          Обучение
        </a>
        <button
          className="browse"
          aria-controls="sections"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Menu size={17} />
          <span>Все разделы</span>
          <strong>Меню</strong>
          <ChevronDown size={15} />
        </button>
        <a className="pentest-link" aria-current={page === "pentest" ? "page" : undefined} href="#pentest">Пентест</a>
        <a className="game-link" href="#game">Игра · Ночной тариф</a>
        <a href="#studio/player" className="mast-score">
          <UserRound size={18} />
          Уровень {r.level}
          <progress value={r.xp % 100} max="100" />
          <small>Прогресс · {r.xp % 100} / 100 XP</small>
        </a>
      </div>
      <nav
        ref={bar}
        id="sections"
        className={open ? "expanded" : ""}
        aria-label="Основная навигация"
      >
        {pages.map(([id, name, Icon]) => {
          const active = page.split("/")[0] === id;
          return (
            <a
              ref={active ? selected : null}
              key={id}
              href={"#" + id}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <Icon />
              <span>{name}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
