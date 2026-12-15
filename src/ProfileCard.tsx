import {growth} from "./studio/progress";
import { confirmedStorySkills, storyCompetencies } from "./secondFrequency/story";
import { activeTitle, rank } from "./specialties";
import { useRef, useState, type CSSProperties } from "react";
import { Download, Pencil } from "lucide-react";
import { ratings, type Profile } from "./model";
import { tracks } from "./course";
import { directions } from "./directions";
import { frames, frameFor } from "./collection";
import { knowledgeCredit, scoringWeights } from "./scoring";
import { useCatalog } from "./Catalog";
import { examPool, examResult, examRounds } from "./examAttempt";

const scoreLabels = { knowledge: "Знания", practice: "Практика", retention: "Удержание" };
function EvidenceSummary({ p }: { p: Profile }) {
  const catalog = useCatalog();
  const exams = catalog.flatMap((lesson) => {
    const attempt = p.exams?.[lesson.id];
    if (!attempt) return [];
    const pool = examPool(lesson, attempt);
    return examResult(attempt, pool)?.errors === 0 ? [examRounds(attempt, pool)] : [];
  });
  const tasks = Object.values(p.ctf ?? {}).flatMap((run) => Object.entries(run?.tasks ?? {}));
  const distinct = (predicate: (task: (typeof tasks)[number][1]) => boolean) =>
    new Set(tasks.filter(([, task]) => predicate(task)).map(([id]) => id)).size;
  const storySkills = [...confirmedStorySkills(p.stories)];
  return <details className="score-breakdown">
    <summary>Учебные результаты</summary>
    <dl>
      <div><dt>Зачёты по двум заданиям</dt><dd>{exams.length}</dd></div>
      <div><dt>В том числе с ручным вводом</dt><dd>{exams.filter((rounds) => rounds.some(({ question }) => question.input)).length}</dd></div>
      <div><dt>Темы, подтверждённые диагностикой</dt><dd>{catalog.filter(({ id }) => knowledgeCredit(p, id) === 0.5).length}</dd></div>
      <div><dt>Зачтённые практикумы в браузере</dt><dd>{p.labBadges?.length ?? 0}</dd></div>
      {storySkills.length > 0 && <div><dt>Навыки «Второй частоты»</dt><dd>{storySkills.map(id => storyCompetencies[id]).join(" / ")}</dd></div>}
      <div><dt>Решённые задачи CTF</dt><dd>{distinct((task) => task.solvedAt !== undefined)}</dd></div>
      <div><dt>Задачи CTF с сохранённым разбором</dt><dd>{distinct((task) => !!task.writeup && Object.values(task.writeup).some((text) => text.trim()))}</dd></div>
    </dl>
    <p>Письменные разборы проверяются самостоятельно. Оценка качества текста и профессиональная аттестация в эти результаты не входят.</p>
  </details>;
}
export function ProfileCard({
  p,
  studio = false,
  edit,
}: {
  p: Profile;
  studio?: boolean;
  edit: () => void;
}) {
  const r = ratings(p),
    real = frameFor(r.ovr);
  const [sample, setSample] = useState(""),
    [error, setError] = useState("");
  const frame = studio ? frames.find((f) => f.name === sample) || real : real,
    preview = frame !== real;
  const card = useRef<HTMLElement>(null);
  async function download() {
    try {
      setError("");
      const { toPng } = await import("html-to-image");
      const url = await toPng(card.current!, { pixelRatio: 2 });
      const a = document.createElement("a");
      a.download = "CyberRank-" + real.name + ".png";
      a.href = url;
      a.click();
    } catch {
      setError("Не удалось создать PNG. Попробуйте ещё раз.");
    }
  }
  return (
    <div className="card-studio">
      <article
        className={"collectible frame-" + frame.name}
        style={{ "--metal": frame.color } as CSSProperties}
        ref={card}
        aria-label="Коллекционная карточка"
      >
        <div className="plate">
          <img src="./pearl.webp" alt="Белая маска кицунэ" />
          <div className="overall">
            <small>OVR</small>
            <strong>{r.ovr}</strong>
          </div>
          <b className="rarity">{frame.name}</b>
          <div className="nameplate">
            <small>
              {preview
                ? "Предпросмотр рамки"
                : rank(r.ovr) + " · уровень " + r.level}
            </small>
            <h2>{p.name || "Рекрут"}</h2>
          </div>
        </div>
        <div className="card-stats">
          {directions.map((t) => (
            <div key={t} title={tracks[t]}>
              <b>{r.values[t]}</b>
              <small>{t}</small>
            </div>
          ))}
        </div>
        <footer>
          CyberRank{" "}
          <span>{p.specialization ? "Маршрут: " + activeTitle(p) : "Учебная карточка"}</span>
        </footer>
      </article>
      {studio ? (
        <div className="studio-controls">
          <label>
            Предпросмотр рамки
            <select
              value={frame.name}
              onChange={(e) => setSample(e.target.value)}
            >
              {frames.map((f) => (
                <option key={f.name}>{f.name}</option>
              ))}
            </select>
          </label>
          <p>
            {preview
              ? "Предпросмотр · порог " + frame.min + " OVR"
              : "Заработанная рамка"}
          </p>
          <details className="score-breakdown">
            <summary>Как считается OVR</summary>
            <dl>
              {(Object.keys(scoreLabels) as (keyof typeof scoreLabels)[]).map((component) => (
                <div key={component}>
                  <dt>{scoreLabels[component]} · вес {scoringWeights[component]}%</dt>
                  <dd>{r.metrics[component].done.toLocaleString("ru-RU")} из {r.metrics[component].total}</dd>
                </div>
              ))}
            </dl>
            {r.limit ? (
              <p>Порог {r.limit.cap} OVR. До снятия порога:
                {r.limit.practiceLeft > 0 && " практикумов — " + r.limit.practiceLeft}
                {r.limit.practiceLeft > 0 && r.limit.retentionLeft > 0 && ", "}
                {r.limit.retentionLeft > 0 && " тем с двумя успешными повторениями — " + r.limit.retentionLeft}.
              </p>
            ) : <p>{r.ovr === 99 ? "Достигнут максимум 99 OVR." : "Все пороги сняты. До максимума: " + (99 - r.ovr) + " OVR."}</p>}
            <p>Курс принёс {growth(p).xp} XP. После расчёта основной оценки уроки добавляют до 40% оставшегося пути к 99 OVR. Бонус растёт как квадратный корень из доли полученного опыта курса. Пороги сохраняются.</p>
          </details>
          <EvidenceSummary p={p} />
          <button onClick={download} disabled={preview}>
            <Download size={16} /> Экспорт PNG
          </button>{" "}
          <button onClick={edit}>
            <Pencil size={15} /> Позывной
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      ) : (
        <a className="card-link" href="#character">
          Мой персонаж →
        </a>
      )}
    </div>
  );
}
