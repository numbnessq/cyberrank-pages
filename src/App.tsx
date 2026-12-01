import { AttackMatrix } from "./AttackMatrix";
import { policyLabs } from "./policyLabs";
import { careerCases, careerReady, careerRoutes } from "./careers";
import { Recovery } from "./Recovery";
import { appendAttempt } from "./activity";
import { ActivityLog } from "./ActivityLog";
import { questionsFor } from "./assessmentModel";
import { cases } from "./casework";
import { inputLabs } from "./inputLabs";
import { reviewLabs } from "./reviewLabs";
import { linuxLabs } from "./linuxLab";
import { Specializations } from "./Specializations";
import { qualified, specialties } from "./specialties";
import { Challenges } from "./Challenges";
import { schedule, answerReview } from "./review";
import { LabHub } from "./LabHub";
import { achievements } from "./achievements";
import {
  lazy,
  Suspense,
  useState,
  useRef,
  useEffect,
  useMemo,
  type FormEvent,
} from "react";
import { lessons as core, type Lesson } from "./course";
import { available, complete, fresh, type Profile } from "./model";
import { SideNav, pages } from "./SideNav";
const SkillTree = lazy(() =>
  import("./SkillTree").then((m) => ({ default: m.SkillTree })),
);
import { ProfileCard } from "./ProfileCard";
import { Dashboard, Records } from "./Dashboard";
import { Result, type Outcome } from "./Result";
import "./rpg.css";
import { Placement } from "./Placement";
import { creditPlacement } from "./assessmentModel";
import { Materials } from "./Materials";
import { transact } from "./database";
import type { Library } from "./library";
import { Catalog } from "./Catalog";
const LessonView = lazy(() => import("./LessonView").then((m) => ({ default: m.LessonView })));
const Reference = lazy(() => import("./Reference").then((m) => ({ default: m.Reference })));
const pentestRoute = [
  "dns", "tcp", "cidr", "routes", "linux", "rights", "logs", "http", "cookies",
  "scope", "off-http-evidence", "off-session", "off-access-matrix", "off-workflow",
  "report", "owasp-a01", "web-audit-tests",
];

export function App() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [focusedAcademy, setFocusedAcademy] = useState(false);
  const lessons = useMemo(
    () => [...core, ...(library?.modules || [])],
    [library?.modules],
  );
  const p = library?.profile || fresh();
  const [error, setError] = useState(""),
    [result, setResult] = useState<Outcome | null>(null),
    [page, setPage] = useState(location.hash.slice(1) || "home"),
    [draft, setDraft] = useState(""),
    [pending, setPending] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const change = () => {
      setPage(location.hash.slice(1) || "home");
      window.scrollTo(0, 0);
    };
    let mounted = true;
    const sync = () => {
      transact()
        .then((v) => {
          if (mounted) setLibrary(v);
        })
        .catch((e) => {
          if (mounted) setError(String(e));
        });
    };
    sync();
    const storage = (e: StorageEvent) => {
      if (e.key === "cyberrank.updated") sync();
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("storage", storage);
    return () => {
      mounted = false;
      window.removeEventListener("hashchange", change);
      window.removeEventListener("storage", storage);
    };
  }, []);
  async function update(fn: (lib: Library) => Library) {
    const value = await transact(fn);
    setLibrary(value);
    try {
      localStorage.setItem("cyberrank.updated", crypto.randomUUID());
    } catch {
      /* The IndexedDB commit has already completed. */
    }
    return value;
  }
  async function save(action: (latest: Profile, catalog: Lesson[]) => Profile) {
    try {
      const lib = await update((v) => ({
        ...v,
        profile: action(v.profile, [...core, ...v.modules]),
      }));
      setError("");
      return lib.profile;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка сохранения.");
      return false;
    }
  }
  function edit(id = "") {
    setPending(id);
    setDraft(p.name);
    dialog.current?.showModal();
  }
  function start(l: Lesson) {
    if (!p.name) edit(l.id);
    else location.hash = l.id;
  }
  async function profile(e: FormEvent) {
    e.preventDefault();
    if (
      draft.trim() &&
      (await save((latest) => ({ ...latest, name: draft.trim() })))
    ) {
      dialog.current?.close();
      if (pending) location.hash = pending;
    }
  }
  async function recordLab(id: string) {
    if (!p.name) {
      edit(page);
      return false;
    }
    return !!(await save((latest) => {
      const policy = policyLabs.find((lab) => lab.id === id);
      const route = careerRoutes.find((r) => r.lab === id);
      if (
        !latest.name ||
        (policy &&
          (!careerReady(latest) ||
            !latest.completed.includes(policy.lesson))) ||
        (route &&
          (!careerReady(latest) ||
            !route.skills.every((skill) => latest.completed.includes(skill))))
      )
        throw Error("Требования практикума не выполнены.");
      if (latest.labBadges?.includes(id)) return latest;
      const title = [...linuxLabs, ...inputLabs, ...reviewLabs, ...cases, ...careerCases, ...policyLabs]
        .find((lab) => lab.id === id)?.title;
      if (!title) throw Error("Практикум не найден.");
      return appendAttempt(
        { ...latest, labBadges: [...(latest.labBadges || []), id] },
        "lab",
        title,
        true,
        0,
      );
    }));
  }
  const selected = lessons.find((l) => l.id === page);
  return (
    <Catalog.Provider value={lessons}>
      <div className="shell">
        <SideNav page={page} />
        <main className="workspace">
          {error && (
            <p role="alert" className="warning">
              {error}
            </p>
          )}
          {!library ? (
            error ? (
              <Recovery
                recover={async (lib) => {
                  const saved = await transact(undefined, lib);
                  setLibrary(saved);
                  setError("");
                }}
              />
            ) : (
              <p>Открываем профиль…</p>
            )
          ) : page === "exams" ? (
            <Placement
              p={p}
              enrol={() => edit("exams")}
              credit={async (lesson, answers, alternate) =>
                !!(await save((v, catalog) => {
                  const current = catalog.find((l) => l.id === lesson.id);
                  if (
                    !current ||
                    JSON.stringify(current) !== JSON.stringify(lesson)
                  )
                    throw Error(
                      "Занятие изменилось. Откройте диагностику заново.",
                    );
                  if (!v.name)
                    throw Error("Создайте профиль для сохранения результата.");
                  const errors = questionsFor(current, alternate).filter(
                    (q, i) => q.key !== answers[i],
                  ).length;
                  const next = schedule(
                    creditPlacement(v, current.id, answers, catalog, alternate),
                    Date.now(),
                  );
                  return appendAttempt(
                    next,
                    "placement",
                    current.title,
                    errors === 0,
                    errors,
                  );
                }))
              }
            />
          ) : page === "labs" ? (
            <LabHub badges={p.labBadges || []} record={recordLab} />
          ) : page === "import" ? (
            <Materials library={library} update={update} />
          ) : page === "tree" ? (
            <Suspense fallback={<p>Загрузка карты…</p>}>
              <SkillTree p={p} start={start} />
            </Suspense>
          ) : page === "character" ? (
            <>
              <h1>Мой персонаж</h1>
              <div className="character-view">
                <ProfileCard studio p={p} edit={() => edit()} />
              </div>
            </>
          ) : page === "result" && result ? (
            <Result value={result} />
          ) : selected &&
            p.name &&
            (p.completed.includes(selected.id) ||
              available(selected.requires, p)) ? (
            <>
              <a className="back" href="#tree">
                ← К дереву навыков
              </a>
              <Suspense fallback={<p role="status">Загрузка урока…</p>}>
                <LessonView
                  key={selected.id}
                  lesson={selected}
                  finish={async (errors) => {
                    let before = p;
                    const after = await save((latest, catalog) => {
                      before = latest;
                      return appendAttempt(
                        schedule(
                          complete(latest, selected.id, catalog),
                          Date.now(),
                        ),
                        "lesson",
                        selected.title,
                        true,
                        errors.length,
                      );
                    });
                    if (after) {
                      setResult({ before, after, lesson: selected, errors });
                      location.hash = "result";
                    }
                  }}
                />
              </Suspense>
            </>
          ) : page === "academy" ? (
            <>
              <h1>Академия</h1>
              <div className="lab-switch" role="group" aria-label="Маршрут обучения">
                <button aria-pressed={!focusedAcademy} onClick={() => setFocusedAcademy(false)}>Все темы</button>
                <button aria-pressed={focusedAcademy} onClick={() => setFocusedAcademy(true)}>Основы пентеста</button>
              </div>
              {focusedAcademy && (
                <p className="subtitle">
                  Начните с сетей и Linux, затем научитесь читать HTTP и проверять правила доступа.
                  Практику по адресации, журналам и правам можно выполнить в <a className="action-link" href="#labs">лабораториях</a>.
                </p>
              )}
              <div className="course-list">
                {(focusedAcademy
                  ? pentestRoute.map((id) => core.find((lesson) => lesson.id === id)!)
                  : lessons).map((l) => (
                  <button
                    disabled={
                      !p.completed.includes(l.id) && !available(l.requires, p)
                    }
                    key={l.id}
                    onClick={() => start(l)}
                  >
                    <small>{l.track}</small>
                    <b>{l.title}</b>
                    <span>
                      {p.completed.includes(l.id)
                        ? "Пройдено"
                        : available(l.requires, p)
                          ? "Открыть"
                          : "Требуется: " +
                            lessons.find((x) => x.id === l.requires)?.title}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : page === "specialties" ? (
            <Specializations
              start={start}
              record={recordLab}
              p={p}
              choose={(id) => {
                void save((v) => {
                  const spec = specialties.find((s) => s.id === id);
                  return spec && qualified(v, spec)
                    ? { ...v, specialization: id }
                    : v;
                });
              }}
            />
          ) : page === "challenges" ? (
            <Challenges
              p={p}
              plan={() => save((v) => schedule(v, Date.now()))}
              answer={async (id, i, r) => {
                let changed = false;
                const saved = await save((v) => {
                  const next = answerReview(v, id, i, Date.now(), r.attempts);
                  changed = next !== v;
                  return changed
                    ? appendAttempt(
                        next,
                        "review",
                        core.find((l) => l.id === id)!.title,
                        !!next.reviews?.[id].streak,
                        next.reviews?.[id].streak ? 0 : 1,
                      )
                    : next;
                });
                return !!saved && changed;
              }}
            />
          ) : page === "attack" ? (
            <AttackMatrix profile={p} start={start} />
          ) : page === "knowledge" ? (
            <Suspense fallback={<p role="status">Загрузка базы знаний…</p>}>
              <Reference />
            </Suspense>
          ) : page === "achievements" ? (
            <>
              <h1>Достижения</h1>
              <div className="award-grid">
                {achievements(p).map((a) => (
                  <section key={a.title}>
                    <small>{a.earned ? "Получено" : "Цель"}</small>
                    <h2>{a.title}</h2>
                    <p>{a.description}</p>
                  </section>
                ))}
              </div>
            </>
          ) : page === "stats" ? (
            <>
              <h1>Статистика</h1>
              <Records p={p} />
              <ActivityLog p={p} />
            </>
          ) : page === "settings" ? (
            <>
              <h1>Настройки</h1>
              <p className="subtitle">
                Локальный профиль · {p.name || "Рекрут"}
              </p>
              <button onClick={() => edit()}>Изменить позывной</button>
            </>
          ) : pages.some(([id]) => id === page) && page !== "home" ? (
            <section className="coming">
              <small>Скоро · Coming Soon</small>
              <h1>{pages.find(([id]) => id === page)?.[1]}</h1>
              <p>
                Этот раздел находится в разработке. Доступные занятия собраны в
                Академии.
              </p>
              <a href="#academy">Перейти в Академию →</a>
            </section>
          ) : (
            <Dashboard p={p} edit={() => edit()} start={start} />
          )}
        </main>
        <dialog ref={dialog}>
          <form onSubmit={profile}>
            <h2>{p.name ? "Настройки профиля" : "Создать профиль"}</h2>
            <p>Карточка и результаты хранятся в этом браузере.</p>
            <label>
              Позывной
              <input
                autoFocus
                required
                maxLength={24}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Ваш никнейм"
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="actions">
              <button type="button" onClick={() => dialog.current?.close()}>
                Отмена
              </button>
              <button className="primary" disabled={!draft.trim()}>
                Сохранить
              </button>
            </div>
          </form>
        </dialog>
      </div>
    </Catalog.Provider>
  );
}
