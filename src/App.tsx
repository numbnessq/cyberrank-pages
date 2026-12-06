import { SecondFrequency } from "./secondFrequency/SecondFrequency";
import { updateStories } from "./secondFrequency/story";
import { BroadcastDesk } from "./firstShift/BroadcastDesk";
import { episodes, record as recordBroadcast } from "./firstShift/story";
import { recordAction, restartOpenContract } from "./contracts/progress";
import { equip } from "./contracts/rewards";
import { Operations } from "./contracts/Operations";
import { AttackMatrix } from "./AttackMatrix";
import { policyLabs } from "./policyLabs";
import { careerCases, careerReady, careerRoutes } from "./careers";
import { Recovery } from "./Recovery";
import { appendAttempt } from "./activity";
import { ActivityLog } from "./ActivityLog";
import { startPlacement, submitPlacement } from "./placementSession";
import { updateCtf } from "./ctf";
import { examPool, examResult, startExam, submitExam } from "./examAttempt";
import { cases } from "./casework";
import { inputLabs } from "./inputLabs";
import { reviewLabs } from "./reviewLabs";
import { linuxLabs } from "./linuxLab";
import { Specializations } from "./Specializations";
import { qualified, specialties } from "./specialties";
import { Challenges } from "./Challenges";
import { schedule, answerReview, answerRepair, revealedReviewExams, scheduleExamMistakes } from "./review";
import { LabHub, localPracticeId } from "./LabHub";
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
import { appLessons, lessons as core, type Lesson } from "./course";
import { available, complete, confirmExam, fresh, type Profile } from "./model";
import { SideNav, pages } from "./SideNav";
const SkillTree = lazy(() =>
  import("./SkillTree").then((m) => ({ default: m.SkillTree })),
);
import { ProfileCard } from "./ProfileCard";
import { Dashboard, Records } from "./Dashboard";
import { FirstWin } from "./FirstWin";
import { PolicyStudio } from "./PolicyStudio";
import { DailyChallenge } from "./DailyChallenge";
import { OrientationView } from "./OrientationView";
import { answerOrientation, beginOrientation, skipOrientation } from "./orientation";
import { clearDailyGuest, mergeDailyGuest, readDailyGuest } from "./dailyModel";
import { Result, type Outcome } from "./Result";
import "./rpg.css";
import { Placement } from "./Placement";
import { Materials } from "./Materials";
import { transact } from "./database";
import { resetProgress, type Library } from "./library";
import { Catalog } from "./Catalog";
import { ElectiveMap, ElectivePracticeView, Notes } from "./ElectiveView";
import { electivePractice } from "./electivePractice";
import { writePractice } from "./practiceJournal";
import { QuickRouteView } from "./QuickRouteView";
import { nextQuickAnswer, quickQuestions } from "./quickRoute";
import { Glossary } from "./Glossary";
import { About, ReminderSettings, ShareAchievement } from "./ExperienceExtras";
import { remindAboutDaily } from "./pwa";
import { AccessRoom, accessRoomId } from "./AccessRoom";
import { resolveRoomPage, roomHref } from "./courseRooms";
const LessonView = lazy(() => import("./LessonView").then((m) => ({ default: m.LessonView })));
const Reference = lazy(() => import("./Reference").then((m) => ({ default: m.Reference })));
const CtfTraining = lazy(() => import("./CtfTraining").then((m) => ({ default: m.CtfTraining })));
const RoomDirectory = lazy(() => import("./AcademyRooms").then((m) => ({ default: m.RoomDirectory })));
const RoomView = lazy(() => import("./AcademyRooms").then((m) => ({ default: m.RoomView })));
const pentestRoute = [
  "dns", "tcp", "cidr", "routes", "linux", "rights", "logs", "http", "cookies",
  "scope", "off-http-evidence", "off-session", "off-access-matrix", "off-workflow",
  "report", "owasp-a01", "web-audit-tests",
];

export function App() {
  const [library, setLibrary] = useState<Library | null>(null);
  const [academySelection, setAcademyMode] = useState<"rooms" | "topics" | "pentest">("rooms");
  const lessons = useMemo(
    () => [...appLessons, ...(library?.modules || [])],
    [library?.modules],
  );
  const p = library?.profile || fresh();
  const progress = library?.profile.engagement;
  useEffect(() => {
    if (!library) return;
    const remind = () => void remindAboutDaily(progress);
    remind();
    window.addEventListener("focus", remind);
    const timer = setInterval(remind, 60000);
    return () => { window.removeEventListener("focus", remind); clearInterval(timer); };
  }, [library, progress]);
  const [error, setError] = useState(""),
    [result, setResult] = useState<(Outcome & { progressResetId?: string }) | null>(null),
    [route, setPage] = useState(location.hash.slice(1) || "home"),
    [draft, setDraft] = useState(""),
    [pending, setPending] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const resetCancel = useRef<HTMLButtonElement>(null);
  const resetExpected = useRef<string | undefined>(undefined);
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState("");
  const [resetNotice, setResetNotice] = useState("");
  const progressResetId = library?.progressResetId;
  const placementAfterEnrol = useRef<string[]>([]);
  const firstWinAfterEnrol = useRef(false);
  const roomPage = resolveRoomPage(route);
  const academyMode = route === "academy/rooms" ? "rooms" : academySelection;
  const focusedAcademy = academyMode === "pentest";
  function showAcademyMode(mode: typeof academySelection) {
    setAcademyMode(mode);
    if (route === "academy/rooms" && mode !== "rooms") location.hash = "academy";
  }
  const page = roomPage?.lab?.href ?? route;
  const roomLesson = roomPage?.detail && (roomPage.stage === "practice" || roomPage.stage === "exam") ? roomPage : undefined;
  const roomBack = roomPage && roomHref(roomPage.room.id, roomPage.stage);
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
      const lib = await update((v) => v.progressResetId !== progressResetId ? v : ({
        ...v,
        profile: action(v.profile, [...appLessons, ...v.modules]),
      }));
      if (lib.progressResetId !== progressResetId) {
        setError("Прогресс был сброшен. Повторите действие с нового состояния.");
        return false;
      }
      setError("");
      return lib.profile;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка сохранения.");
      return false;
    }
  }
  async function leaveOrientation() {
    if (await save((latest) => ({ ...latest, orientation: skipOrientation(latest.orientation) }))) {
      location.hash = "home";
    }
  }
  async function confirmReset(event: FormEvent) {
    event.preventDefault();
    if (resetBusy) return;
    setResetBusy(true);
    setResetError("");
    try {
      const id = crypto.randomUUID();
      const saved = await update((current) => current.progressResetId === resetExpected.current
        ? resetProgress(current, id) : current);
      if (saved.progressResetId === id) {
        try {
          localStorage.removeItem("cyberrank.profile.v1");
        } catch {
          /* IndexedDB is the authoritative profile. */
        }
      }
      setResult(null);
      setError("");
      setResetNotice(saved.progressResetId === id ? "Прогресс сброшен." : "Прогресс уже был сброшен в другой вкладке.");
      resetDialog.current?.close();
    } catch (e) {
      setResetError(e instanceof Error ? e.message : "Не удалось сбросить прогресс.");
    } finally {
      setResetBusy(false);
    }
  }
  function edit(id = "", placementIds: string[] = [], firstWin = false) {
    placementAfterEnrol.current = placementIds;
    firstWinAfterEnrol.current = firstWin;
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
    if (!draft.trim()) return;
    const guest = readDailyGuest();
    const saved = await save((latest, catalog) => {
      const merged = mergeDailyGuest(latest.engagement, guest);
      const engagement = firstWinAfterEnrol.current ? { ...merged, firstWin: true as const } : merged;
      return startPlacement({ ...latest, name: draft.trim(), ...(engagement ? { engagement } : {}) },
        catalog, placementAfterEnrol.current, crypto.randomUUID());
    });
    if (saved) {
      if (guest.daily?.length) clearDailyGuest();
      dialog.current?.close();
      if (pending) location.hash = pending;
    }
  }
  async function recordLab(id: string) {
    if (!p.name) {
      edit(route);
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
  const selected = lessons.find((l) => l.id === (roomLesson?.detail ?? page));
  const practice = electivePractice.find(({ id }) => id === page);
  const treeTarget = page.startsWith("tree/") ? lessons.find(({ id }) => id === page.slice(5)) : undefined;
  const labTitle = (id: string) => electivePractice.find((item) => item.id === id)?.title ??
    (id === accessRoomId ? "Комната 1. Чей это объект?" : undefined) ??
    (id === "policy-studio" ? "Пульт доступа к архиву" : undefined) ??
    (id === "first-win" ? "Первый взлом за 60 секунд" : undefined) ??
    (id.startsWith("daily-puzzle-") ? "Ежедневный вызов · задание " + id.slice(13) : undefined) ??
    [...linuxLabs, ...inputLabs, ...reviewLabs, ...cases, ...careerCases, ...policyLabs].find((item) => item.id === id)?.title ?? id;
  const savePractice = async (id: string, note?: string) => !!await save((latest) => ({
    ...latest, practiceJournal: writePractice(latest.practiceJournal, id, Date.now(), note),
  }));
  const routeLessons = pentestRoute.map((id) => core.find((lesson) => lesson.id === id)!);
  const routeNext = routeLessons.find((lesson) =>
    !p.completed.includes(lesson.id) && available(lesson.requires, p));
  if (page === "second-frequency" && library) {
    return <main className="sf-game-host">
      <SecondFrequency stories={p.stories} act={async action => !!(await save(latest => ({
        ...latest, stories: updateStories(latest.stories, action),
      })))}/>
    </main>;
  }
  return (
    <Catalog.Provider value={lessons}>
      <div className="shell">
        <SideNav page={roomPage || page === "academy/rooms" ? "academy" : page} />
        <main className="workspace" key={page === "settings" ? "settings" : progressResetId ?? "workspace"}>
          {library && roomPage?.lab && <p><a className="back" href={roomBack}>← К лабораториям комнаты</a></p>}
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
          ) : page === "first-shift" ? (
            <BroadcastDesk saved={p.broadcast} act={async m=>{await save(latest=>({...latest,broadcast:recordBroadcast(latest.broadcast,m)}));}}
              reset={async()=>{await save(latest=>({...latest,broadcast:undefined}));}}/>
          ) : page === "contracts" || page.startsWith("contracts/") ? (
            <Operations reset={async id=>{await save(latest=>restartOpenContract(latest,id));}} decor={p.decor} equip={async id => {
              await save(latest => ({...latest, decor:equip(latest.campaign ?? {}, latest.decor, id)}));
            }} campaign={p.campaign ?? {}} id={page.split("/")[1]} act={async (id, action) => {
              await save(latest => recordAction(latest,id,action));
            }}/>
          ) : page === "orientation" ? (
            <OrientationView state={p.orientation} skip={leaveOrientation} start={async () => {
              const seed = crypto.getRandomValues(new Uint32Array(1))[0];
              await save((latest) => ({
                ...latest,
                orientation: beginOrientation(latest.orientation, Date.now(), seed, crypto.randomUUID()),
              }));
            }} answer={async (id, index, response) => {
              await save((latest) => ({
                ...latest,
                orientation: answerOrientation(latest.orientation, id, index, response, Date.now()),
              }));
            }} />
          ) : page === "daily" ? (
            <DailyChallenge named={!!p.name} progress={p.engagement} journal={p.practiceJournal} saveNote={savePractice} save={async (action) => {
              await save((latest) => latest.name ? { ...latest, engagement: action(latest.engagement) } : latest);
            }} />
          ) : page === "policy-studio" ? (
            <PolicyStudio saved={!!p.engagement?.policyLab} entry={p.practiceJournal?.entries["policy-studio"]}
              saveNote={(note) => savePractice("policy-studio", note)} record={async () => {
              await save((latest) => latest.name
                ? { ...latest, engagement: { ...latest.engagement, policyLab: true } } : latest);
            }} />
          ) : page === "quick-level" ? (
            <QuickRouteView state={p.quickRoute} answer={async (index, response) => {
              await save((latest) => ({ ...latest, quickRoute: nextQuickAnswer(latest.quickRoute, index, response) }));
            }} skip={async () => {
              if (await save((latest) => ({ ...latest, quickRoute: { ...latest.quickRoute, version: 1,
                answers: latest.quickRoute?.answers ?? [], skipped: true } }))) location.hash = "tree";
            }} />
          ) : page === "first-win" ? (
            <FirstWin saved={!!p.engagement?.firstWin} offerQuick={!p.quickRoute?.skipped && (p.quickRoute?.answers.length ?? 0) < quickQuestions.length}
              entry={p.practiceJournal?.entries["first-win"]} saveNote={(value) => savePractice("first-win", value)} save={async () => {
              if (!p.name) edit("first-win", [], true);
              else await save((latest) => latest.name
                ? { ...latest, engagement: { ...latest.engagement, firstWin: true } } : latest);
            }} />
          ) : page === "exams" || page === "route-exams" ? (
            <Placement
              p={p}
              routeIds={page === "route-exams" ? pentestRoute : undefined}
              begin={async (ids) => {
                if (!p.name) edit(page, ids);
                else await save((v, catalog) => startPlacement(v, catalog, ids, crypto.randomUUID()));
              }}
              submit={async (id, position, answer) => {
                await save((v, catalog) => submitPlacement(v, catalog, id, position, answer, Date.now()));
              }}
              reset={async (id) => {
                await save((v) => {
                  if (v.placementSession?.id !== id) return v;
                  const updated = { ...v };
                  delete updated.placementSession;
                  return updated;
                });
              }}
            />
          ) : page === "ctf" || page.startsWith("ctf/") ? (
            <Suspense fallback={<p role="status">Загрузка CTF…</p>}>
              <CtfTraining key={route} initialTask={page.slice(4)} runs={p.ctf ?? {}} named={!!p.name} enrol={() => edit(route)} act={async (set, mode, action) => {
                const profile = await save((latest) => {
                  if (!latest.name) return latest;
                  const runs = latest.ctf ?? {};
                  const ctf = updateCtf(runs, set, mode, action);
                  return ctf === runs ? latest : { ...latest, ctf };
                });
                return profile ? profile.ctf : undefined;
              }} />
            </Suspense>
          ) : page === accessRoomId ? (
            <AccessRoom entry={p.practiceJournal?.entries[accessRoomId]} save={(value) => savePractice(accessRoomId, value)} />
          ) : practice ? (
            <ElectivePracticeView key={practice.id} item={practice} entry={p.practiceJournal?.entries[practice.id]}
              save={(note) => savePractice(practice.id, note)} />
          ) : page === "labs" || page.startsWith("labs/") || page === localPracticeId || page.startsWith(localPracticeId + "/") ? (
            <LabHub key={route} initialId={page.startsWith(localPracticeId) ? localPracticeId : page.startsWith("labs/") ? page.slice(5) : undefined}
              focused={!!roomPage?.lab} initialExercise={page.startsWith(localPracticeId + "/") ? page.slice(localPracticeId.length + 1) : undefined} badges={p.labBadges || []}
              record={recordLab} journal={p.practiceJournal} saveNote={(id, note) => savePractice(id, note)} />
          ) : page === "import" ? (
            <Materials library={library} update={update} />
          ) : page === "tree" || treeTarget ? (
            <>
              <a className="action-link" href="#orientation">Входной тест</a>
              {treeTarget && <p role="status">Рекомендуемая тема · {treeTarget.title}</p>}
              <Suspense fallback={<p>Загрузка карты…</p>}>
                <SkillTree key={page} p={p} start={start} target={treeTarget?.id.startsWith("elective-") ? undefined : treeTarget?.id} />
              </Suspense>
              <ElectiveMap profile={p} start={start} target={treeTarget?.id} />
            </>
          ) : page === "character" ? (
            <>
              <h1>Мой персонаж</h1>
              <div className="character-view">
                <ProfileCard studio p={p} edit={() => edit()} />
              </div>
              <Notes journal={p.practiceJournal} ctf={p.ctf} label={labTitle} />
            </>
          ) : page === "result" && result && result.progressResetId === progressResetId ? (
            <Result value={result} />
          ) : selected &&
            (roomLesson?.stage === "practice" || (p.name &&
            (p.completed.includes(selected.id) || available(selected.requires, p)))) ? (
            <>
              <a className="back" href={roomBack ?? "#tree"}>
                {roomLesson ? "← В комнату · " + roomLesson.room.title : "← К дереву навыков"}
              </a>
              {episodes.some(e=>e.lesson===selected.id) && <p><a className="action-link" href="#first-shift">Разыграть основы за пультом радиостанции</a></p>}
              <Suspense fallback={<p role="status">Загрузка урока…</p>}>
                <LessonView
                  key={route}
                  lesson={selected}
                  initialStage={roomLesson?.stage === "practice" ? "practice" : roomLesson ? "exam" : undefined}
                  roomExamHref={roomLesson ? roomHref(roomLesson.room.id, "exam") : undefined}
                  roomTheoryHref={roomLesson ? roomHref(roomLesson.room.id, "theory", selected.id) : undefined}
                  attempt={roomLesson?.stage === "practice" ? undefined : p.exams?.[selected.id]}
                  revealed={revealedReviewExams(selected.id, p.reviews?.[selected.id])}
                  begin={async () => {
                    await save((latest, catalog) => {
                      const lesson = catalog.find((item) => item.id === selected.id);
                      if (!lesson || !latest.name || (!latest.completed.includes(lesson.id) && !available(lesson.requires, latest))) return latest;
                      const previous = latest.exams?.[lesson.id];
                      const revealed = revealedReviewExams(lesson.id, latest.reviews?.[lesson.id]);
                      const next = startExam(previous, examPool(lesson, previous, revealed), Date.now(), crypto.randomUUID());
                      return next && next !== previous
                        ? { ...latest, exams: { ...latest.exams, [lesson.id]: next } }
                        : latest;
                    });
                  }}
                  finish={async (id, question, answer, errors) => {
                    let before = p;
                    let passed = false;
                    const after = await save((latest, catalog) => {
                      before = latest;
                      const lesson = catalog.find((item) => item.id === selected.id);
                      if (!lesson || !latest.name || (!latest.completed.includes(lesson.id) && !available(lesson.requires, latest))) return latest;
                      const now = Date.now();
                      const previous = latest.exams?.[lesson.id];
                      const pool = examPool(lesson, previous);
                      const next = submitExam(previous, pool, id, question, answer, now);
                      if (!next || next === previous) return latest;
                      const updated = { ...latest, exams: { ...latest.exams, [lesson.id]: next } };
                      const outcome = examResult(next, pool);
                      if (!outcome) return updated;
                      passed = outcome.errors === 0;
                      const profile = passed ? schedule(confirmExam(complete(updated, lesson.id, catalog), lesson.id), now)
                        : scheduleExamMistakes(updated, lesson.id, pool, now);
                      return appendAttempt(profile, "lesson", lesson.title, passed, errors.length + outcome.errors, now);
                    });
                    if (after && passed) {
                      setResult({ before, after, lesson: selected, errors, progressResetId, returnHref: roomBack });
                      location.hash = "result";
                    }
                  }}
                />
              </Suspense>
            </>
          ) : roomPage ? (
            <Suspense fallback={<p role="status">Загрузка комнаты…</p>}>
              <RoomView key={route} room={roomPage.room} stage={roomPage.stage} detail={roomPage.detail} profile={p} launch={(href) => {
                if (!p.name && roomPage.stage === "exam") edit(href.slice(1));
                else location.hash = href;
              }} />
            </Suspense>
          ) : page === "academy" || page === "academy/rooms" ? (
            <>
              <h1>Академия</h1>
              <div className="lab-switch" role="group" aria-label="Маршрут обучения">
                <button aria-pressed={academyMode === "rooms"} onClick={() => showAcademyMode("rooms")}>Комнаты</button>
                <button aria-pressed={academyMode === "topics"} onClick={() => showAcademyMode("topics")}>Все темы</button>
                <button aria-pressed={focusedAcademy} onClick={() => showAcademyMode("pentest")}>Пентест и CTF</button>
              </div>
              {academyMode === "rooms" && <Suspense fallback={<p role="status">Загрузка комнат…</p>}><RoomDirectory profile={p} /></Suspense>}
              {focusedAcademy && (
                <>
                  <p className="subtitle">
                    Начните с сетей и Linux, затем разберите HTTP и правила доступа.
                    Для закрепления есть <a className="action-link" href="#labs">лаборатории</a> и{" "}
                    <a className="action-link" href="#local-practice">локальные задания на Python</a>.
                  </p>
                  <a className="action-link" href="#route-exams">Входная диагностика маршрута</a>
                  <p><a className="action-link" href={"#" + accessRoomId}>Комната 1. Чей это объект?</a>{" "}
                    {p.practiceJournal?.entries[accessRoomId] && <small>Пройдено</small>}</p>
                  {routeNext ? (
                    <p className="study-context">
                      Следующий шаг · <button onClick={() => start(routeNext)}>{routeNext.title}</button>{" "}
                      {routeNext.requires ? "Предпосылка уже зачтена." : "Тема доступна без предпосылок."}
                    </p>
                  ) : <p className="study-context">Все темы маршрута зачтены. Проверьте удержание в «Испытаниях».</p>}
                </>
              )}
              {academyMode !== "rooms" && <div className="course-list">
                {(focusedAcademy
                  ? routeLessons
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
              </div>}
            </>
          ) : page === "specialties" ? (
            <Specializations
              start={start}
              record={recordLab}
              saveNote={savePractice}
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
              repair={async (lesson, expected, value) => {
                let changed = false;
                const saved = await save((latest) => {
                  const next = answerRepair(latest, lesson, expected, value, Date.now());
                  changed = latest !== next;
                  return next;
                });
                return !!saved && changed;
              }}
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
          ) : page === "glossary" ? (
            <Glossary />
          ) : page === "about" ? (
            <About />
          ) : page === "knowledge" || page.startsWith("knowledge/") ? (
            <Suspense fallback={<p role="status">Загрузка базы знаний…</p>}>
              <Reference key={page} topic={page.startsWith("knowledge/") ? page.slice(10) : undefined} />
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
              <ShareAchievement profile={p} />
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
              <p><a className="action-link" href="#orientation">Входной тест</a></p>
              <p><a className="action-link" href="#quick-level">Короткий тест уровня</a></p>
              <p><a className="action-link" href="#about">О проекте</a></p>
              <ReminderSettings />
              <section className="progress-reset">
                <h2>Учебный прогресс</h2>
                <p>Начните обучение заново с тем же позывным и библиотекой уроков.</p>
                <button type="button" className="danger-action" onClick={() => {
                  resetExpected.current = progressResetId;
                  setResetNotice("");
                  setResetError("");
                  resetDialog.current?.showModal();
                  resetCancel.current?.focus();
                }}>Сбросить прогресс</button>
                {resetNotice && <p role="status">{resetNotice}</p>}
              </section>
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
            <Dashboard p={p} edit={() => edit()} start={start} skipOrientation={leaveOrientation} />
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
        <dialog ref={resetDialog} aria-labelledby="reset-title" aria-describedby="reset-description"
          onCancel={(event) => { if (resetBusy) event.preventDefault(); }}>
          <form onSubmit={confirmReset}>
            <h2 id="reset-title">Сбросить учебный прогресс?</h2>
            <p id="reset-description">Зачёты, рейтинг, достижения, история попыток и разборы CTF будут удалены. Позывной и импортированные уроки сохранятся.</p>
            <p>Вернуть результаты можно из заранее скачанной резервной копии.</p>
            {resetError && <p role="alert">{resetError}</p>}
            <div className="actions">
              <button type="button" ref={resetCancel} disabled={resetBusy} onClick={() => resetDialog.current?.close()}>Отмена</button>
              <button type="submit" className="danger-action" disabled={resetBusy}>{resetBusy ? "Сбрасываем…" : "Сбросить прогресс"}</button>
            </div>
          </form>
        </dialog>
      </div>
    </Catalog.Provider>
  );
}
