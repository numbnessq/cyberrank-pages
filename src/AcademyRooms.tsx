import { useEffect, useRef } from "react";
import { ArrowRight, BookOpen, ClipboardCheck, FlaskConical, ListChecks } from "lucide-react";
import { courseRooms, roomHref, roomLabSlug, roomStages, type CourseRoom, type RoomStage } from "./courseRooms";
import { useCatalog } from "./Catalog";
import { available, type Profile } from "./model";
import { StudyGuide } from "./StudyGuide";
import { lessonIssueLink, lessonSources } from "./lessonSources";
import "./courseRooms.css";

const stageIcons = { theory: BookOpen, practice: ListChecks, labs: FlaskConical, exam: ClipboardCheck };
const totalTopics = courseRooms.reduce((sum, room) => sum + room.topics.length, 0);
const passedExam = (id: string, profile: Profile) => profile.completed.includes(id) &&
  (!profile.placement?.includes(id) || !!profile.examConfirmed?.includes(id));

function labComplete(id: string | undefined, profile: Profile) {
  return !!id && (!!profile.labBadges?.includes(id) || !!profile.practiceJournal?.entries[id] ||
    (id === "policy-studio" && !!profile.engagement?.policyLab) ||
    Object.values(profile.ctf ?? {}).some((run) => run?.tasks[id]?.solvedAt !== undefined));
}

export function RoomDirectory({ profile }: { profile: Profile }) {
  const catalog = useCatalog();
  const totalDone = courseRooms.reduce((sum, room) => sum + room.topics.filter((id) => passedExam(id, profile)).length, 0);
  const next = courseRooms.find(({ topics }) => topics.some((id) => {
    const lesson = catalog.find((item) => item.id === id);
    return lesson && !passedExam(id, profile) && (profile.completed.includes(id) || available(lesson.requires, profile));
  }));
  const groups = [...new Set(courseRooms.map(({ group }) => group))];
  return <div className="room-directory">
    <section className="room-intro" aria-label="Программа по комнатам">
      <div>
        <h2>Учебные комнаты</h2>
        <p>Выбери тему и пройди её в одном месте: разбор, задача, лаборатория и зачёт.</p>
        {next && <a className="primary action-link" href={roomHref(next.id)}>
          {totalDone ? "Продолжить · " : "Начать · "}{next.title} <ArrowRight size={17} aria-hidden="true" />
        </a>}
      </div>
      <div className="room-intro-progress">
        <span>Экзамены по темам</span>
        <strong>{totalDone} / {totalTopics}</strong>
        <progress value={totalDone} max={totalTopics} aria-label="Экзамены по темам" />
      </div>
    </section>
    {groups.map((group) => <section key={group} className="room-group" aria-label={group}>
      <h2>{group}</h2>
      <ul className="room-grid">
        {courseRooms.filter((room) => room.group === group).map((room) => {
          const exams = room.topics.filter((id) => passedExam(id, profile)).length;
          return <li key={room.id}>
            <a className="room-card" href={roomHref(room.id)}>
              <span className="room-card-top"><strong>{room.title}</strong><ArrowRight size={17} aria-hidden="true" /></span>
              <span>{room.goal}</span>
              <span className="room-count">Тем · {room.topics.length} <span>Зачёты · {exams}/{room.topics.length}</span></span>
            </a>
          </li>;
        })}
      </ul>
    </section>)}
  </div>;
}

export function RoomView({ room, stage, detail, profile, launch }: {
  room: CourseRoom; stage: RoomStage; detail?: string; profile: Profile; launch: (href: string) => void;
}) {
  const catalog = useCatalog();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  const topics = room.topics.flatMap((id) => catalog.find((item) => item.id === id) ?? []);
  const topic = topics.find(({ id }) => id === detail);
  const nextStage = roomStages[roomStages.findIndex(([id]) => id === stage) + 1];
  const nextRoom = courseRooms[courseRooms.indexOf(room) + 1];
  const examCount = topics.filter(({ id }) => passedExam(id, profile)).length;
  return <article className="course-room">
    <a className="back" href="#academy/rooms">← Все комнаты</a>
    <header className="room-header">
      <div><p>{room.group}</p><h1 ref={heading} tabIndex={-1}>{room.title}</h1><p>{room.goal}</p></div>
      <p className="room-header-count"><strong>{examCount}/{topics.length}</strong><span>тем зачтено экзаменом</span></p>
    </header>
    <nav className="room-stages" aria-label="Этапы комнаты">
      {roomStages.map(([id, title]) => {
        const Icon = stageIcons[id];
        return <a key={id} href={roomHref(room.id, id)} aria-current={id === stage ? "page" : undefined}>
          <Icon size={18} aria-hidden="true" /> {title}
        </a>;
      })}
    </nav>
    {stage === "theory" && topic ? <section className="room-reading">
      <a className="back" href={roomHref(room.id)}>← Темы комнаты</a>
      <h2>{topic.title}</h2>
      <a className="primary action-link" href={"#learn/"+topic.id+"/1"}>Пройти интерактивный урок <ArrowRight/></a>
      <StudyGuide lesson={topic} />
      <ul className="room-sources">{lessonSources(topic).map(({ label, url }) => <li key={url}>
        <a href={url} target="_blank" rel="noopener noreferrer">{label}</a>
      </li>)}<li><a href={lessonIssueLink(topic)} target="_blank" rel="noopener noreferrer">Сообщить об ошибке</a></li></ul>
    </section> : stage === "labs" ? <section className="room-activity">
      <h2>Лаборатории комнаты</h2>
      <p>Проверь навык на учебных данных. Зачтённые лаборатории отмечаются в профиле.</p>
      <ul className="room-items">{room.labs.map(({ title, href, credit }) => <li key={href}>
        <a href={roomHref(room.id, "labs", roomLabSlug(href))}>{title} <ArrowRight size={16} aria-hidden="true" /></a>
        {labComplete(credit, profile) && <span>Выполнено</span>}
      </li>)}</ul>
    </section> : <section className="room-activity">
      <h2>{stage === "theory" ? "Темы комнаты" : stage === "practice" ? "Тренировочные задачи" : "Экзамен комнаты"}</h2>
      <p>{stage === "theory" ? "Читай темы по порядку или открой нужную как справку."
        : stage === "practice" ? "Проверь себя на примере из урока. Ошибку можно исправить сразу."
        : "Зачти каждую тему комнаты. Прогресс берётся из уже пройденных экзаменов."}</p>
      <ul className="room-items">{topics.map((lesson) => {
        const ready = profile.completed.includes(lesson.id) || available(lesson.requires, profile);
        const done = passedExam(lesson.id, profile);
        const next = roomHref(room.id, stage, lesson.id);
        const requirement = catalog.find(({ id }) => id === lesson.requires);
        return <li key={lesson.id}>
          {stage === "theory" ? <a href={next}>{lesson.title} <ArrowRight size={16} aria-hidden="true" /></a>
            : <button disabled={stage === "exam" && !ready} onClick={() => launch(next)}>{lesson.title} <ArrowRight size={16} aria-hidden="true" /></button>}
          {stage === "exam" && <span>{done ? "Зачтено" : !ready ? "Сначала: " + (requirement?.title ?? "предыдущая тема") : "К зачёту"}</span>}
        </li>;
      })}</ul>
    </section>}
    <footer className="room-next">
      {nextStage ? <a className="primary action-link" href={roomHref(room.id, nextStage[0])}>{nextStage[1]} <ArrowRight size={17} aria-hidden="true" /></a>
        : nextRoom && <a className="action-link" href={roomHref(nextRoom.id)}>Следующая комната · {nextRoom.title} <ArrowRight size={17} aria-hidden="true" /></a>}
    </footer>
  </article>;
}
