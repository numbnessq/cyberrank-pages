import { useState, useLayoutEffect, useRef } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Search,
  X,
  BookMarked,
  FlaskConical,
} from "lucide-react";
import type { Profile } from "../../model";
import { chapters, readings, type Reading } from "./library";
import { titles } from "../labs/track";
import "./reading.css";

const home = "#studio/theory";
const link = (lesson: Reading) => home + "/" + lesson.id;
const number = (n: number) => String(n + 1).padStart(2, "0");
const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9]+/g, "");
const origin = {
  text: "Тема из доступных материалов. Объяснение и пример написаны для CyberRank.",
  context:
    "Авторский разбор с точки зрения защиты. Материал послужил отправной точкой.",
  partial:
    "Авторское введение по теме курса. Комплект томов неполный, содержание курса не проверено.",
  locked:
    "Авторское введение по теме курса. Архив зашифрован, содержание курса не проверено.",
};
type Props = {
  p: Profile;
  id?: string;
  commit: (change: (p: Profile) => Profile) => Promise<boolean>;
};

export function Shelf({ p }: { p: Profile }) {
  const seen = p.reading ?? [];
  const current = readings.find((r) => !seen.includes(r.id));
  return (
    <section className="rd-shelf" aria-label="Теория">
      <a href={home} className="rd-cover">
        <BookOpen />
        <span>
          <b>Теория по темам</b>
          <small>
            {chapters.length} разделов ·{" "}
            {seen.length
              ? "Прочитано " + seen.length + " из " + readings.length
              : readings.length + " тема с примерами"}
          </small>
        </span>
        <ChevronRight />
      </a>
      {current && (
        <a className="rd-jump" href={link(current)}>
          <span>
            <small>{seen.length ? "Дальше по порядку" : "Первая тема"}</small>
            <b>{current.title}</b>
          </span>
          <ArrowRight />
        </a>
      )}
    </section>
  );
}

function Catalog({ seen }: { seen: string[] }) {
  const [query, filter] = useState("");
  const term = clean(query);
  const groups = chapters
    .map((c, i) => ({
      ...c,
      i,
      entries: c.entries.filter((r) =>
        [
          c.title,
          r.title,
          r.source,
          r.concept,
          r.takeaway,
          r.lead,
          ...r.views.flat(),
        ].some((v) => clean(v).includes(term)),
      ),
    }))
    .filter((c) => c.entries.length);
  const next = readings.find((r) => !seen.includes(r.id));
  return (
    <main className="rd-page">
      <div className="rd-intro">
        <div>
          <div className="rd-brow">
            <BookMarked /> Прочитано {seen.length} из {readings.length}
          </div>
          <h1>Теория по темам</h1>
          <p>
            Открой любой раздел или читай по порядку. В каждом примере можно
            сравнить две ситуации.
          </p>
        </div>
        {next && (
          <a href={link(next)} className="rd-primary">
            {seen.length ? "Продолжить чтение" : "Начать с первой темы"}
            <ArrowRight />
          </a>
        )}
      </div>
      <div className="rd-search">
        <Search />
        <input
          type="search"
          aria-label="Поиск по теории"
          placeholder="Тема, понятие или источник"
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
        {query && (
          <button aria-label="Очистить поиск" onClick={() => filter("")}>
            <X />
          </button>
        )}
        <span role="status">
          {groups.reduce((n, g) => n + g.entries.length, 0)} из{" "}
          {readings.length}
        </span>
      </div>
      <div className="rd-index">
        {groups.map((c) => (
          <section key={c.title}>
            <h2>
              <span>{number(c.i)}</span>
              {c.title}
            </h2>
            {c.entries.map((r) => (
              <a key={r.id} href={link(r)}>
                <span>
                  {r.title}
                  {(term || r.basis === "locked" || r.basis === "partial") && (
                    <small>
                      {term
                        ? r.source
                        : r.basis === "partial"
                          ? "Введение · неполный комплект"
                          : "Введение · архив закрыт"}
                    </small>
                  )}
                </span>
                {seen.includes(r.id) ? (
                  <CircleCheck aria-label="Прочитано" />
                ) : (
                  <ChevronRight />
                )}
              </a>
            ))}
          </section>
        ))}
      </div>
      {!groups.length && (
        <p className="rd-empty">
          Совпадений нет. Попробуй другое слово или сократи запрос.
        </p>
      )}
    </main>
  );
}

function Comparison({ lesson }: { lesson: Reading }) {
  const [part, pick] = useState(0);
  const [, example, reason] = lesson.views[part];
  return (
    <section className="rd-compare" aria-label="Сравнение двух ситуаций">
      <div className="rd-brow">Сравни две ситуации</div>
      <div className="rd-switch">
        {lesson.views.map(([label], i) => (
          <button key={i} aria-pressed={i === part} onClick={() => pick(i)}>
            {label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <div key={part} className="rd-sample">
          <code>{example}</code>
          <p>{reason}</p>
        </div>
      </div>
    </section>
  );
}

export function Reader({ p, id, commit }: Props) {
  const [error, setError] = useState(false),
    [saving, save] = useState(false);
  const seen = p.reading ?? [];
  const i = readings.findIndex((r) => r.id === id);
  const lesson = readings[i];
  const nav = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const list = nav.current;
    const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !current || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft +=
      current.getBoundingClientRect().left - list.getBoundingClientRect().left;
  }, [id]);
  if (!lesson) return <Catalog seen={seen} />;
  const chapter = chapters.find((c) => c.entries.includes(lesson))!;
  const previous = readings[i - 1],
    next = readings[i + 1],
    done = seen.includes(lesson.id);
  async function toggle() {
    if (saving) return;
    save(true);
    try {
      const ok = await commit((profile) => {
        const current = profile.reading ?? [];
        const updated = done
          ? current.filter((x) => x !== lesson.id)
          : Array.from(new Set([...current, lesson.id]));
        return { ...profile, reading: updated };
      });
      setError(!ok);
    } catch {
      setError(true);
    } finally {
      save(false);
    }
  }
  return (
    <main className="rd-page rd-reader">
      <aside>
        <a className="rd-back" href={home}>
          <ChevronLeft />
          Все темы
        </a>
        <h2>{chapter.title}</h2>
        <nav ref={nav} aria-label="В этом разделе">
          {chapter.entries.map((r, j) => (
            <a
              key={r.id}
              aria-current={r === lesson ? "page" : undefined}
              href={link(r)}
            >
              <small>{seen.includes(r.id) ? <Check /> : number(j)}</small>
              {r.title}
            </a>
          ))}
        </nav>
        {chapter.practice && (
          <a className="rd-practice" href={"#studio/" + chapter.practice}>
            <FlaskConical />
            <span>Практика · {titles[chapter.practice]}</span>
          </a>
        )}
      </aside>
      <article>
        <div className="rd-brow">
          Тема {number(i)} из {readings.length} <span>·</span> {chapter.title}
        </div>
        <h1>{lesson.title}</h1>
        {(lesson.basis === "partial" || lesson.basis === "locked") && (
          <p className="rd-note">{origin[lesson.basis]}</p>
        )}
        <p className="rd-lead">{lesson.lead}</p>
        <p>{lesson.concept}</p>
        <Comparison lesson={lesson} />
        <p className="rd-conclusion">{lesson.takeaway}</p>
        <details className="rd-source">
          <summary>Об этой теме</summary>
          <b>{lesson.source}</b>
          <p>{origin[lesson.basis]}</p>
        </details>
        <div className="rd-mark">
          <button disabled={saving} aria-pressed={done} onClick={toggle}>
            {done ? (
              <>
                <CircleCheck />
                Прочитано
              </>
            ) : (
              <>
                <Check />
                Отметить прочитанным
              </>
            )}
          </button>
          <small role="status">
            {error
              ? "Не удалось сохранить. Попробуй ещё раз."
              : saving
                ? "Сохранение…"
                : "Прочитано " +
                  seen.length +
                  " из " +
                  readings.length +
                  " · без XP и OVR"}
          </small>
        </div>
        <div className="rd-next">
          {previous && (
            <a href={link(previous)}>
              <ChevronLeft />
              Назад
            </a>
          )}
          <a className="rd-primary" href={next ? link(next) : home}>
            {next ? "Дальше · " + next.title : "Вернуться к темам"}
            <ArrowRight />
          </a>
        </div>
      </article>
    </main>
  );
}
