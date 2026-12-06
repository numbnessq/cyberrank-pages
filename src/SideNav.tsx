import { useState } from "react";
import {
  Award,
  Book,
  BookOpen,
  ChartNoAxesCombined,
  Compass,
  Gamepad2,
  FileUp,
  Flag,
  FlaskConical,
  GraduationCap,
  Layers,
  Menu,
  PanelLeftClose,
  Settings,
  ShieldCheck,
  UserRound,
  Waypoints,
} from "lucide-react";
export const pages = [
  ["home", "Центр подготовки", Compass],
  ["second-frequency", "Игра", Gamepad2],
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
export function SideNav({ page }: { page: string }) {
  const [compact, setCompact] = useState(false),
    [mobile, setMobile] = useState(false);
  return (
    <aside
      className={
        "rail " + (compact ? "compact " : "") + (mobile ? "mobile-open" : "")
      }
    >
      <div className="rail-head">
        <a className="wordmark" href="#home" aria-label="CyberRank">
          <Layers />
          <b>CyberRank</b>
        </a>
        <button
          className="desktop-toggle"
          aria-label={compact ? "Развернуть меню" : "Свернуть меню"}
          aria-expanded={!compact}
          onClick={() => setCompact(!compact)}
        >
          <PanelLeftClose size={16} />
        </button>
        <button
          className="mobile-toggle"
          aria-label="Меню"
          aria-expanded={mobile}
          onClick={() => setMobile(!mobile)}
        >
          <Menu size={19} />
        </button>
      </div>
      <nav aria-label="Основная навигация">
        {pages.map(([id, name, Icon]) => (
          <a
            key={id}
            href={"#" + id}
            aria-label={name}
            title={name}
            aria-current={page === id ? "page" : undefined}
            onClick={() => setMobile(false)}
          >
            <Icon size={18} />
            <span>{name}</span>
          </a>
        ))}
      </nav>
    </aside>
  );
}
