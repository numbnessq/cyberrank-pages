import { useEffect, useState } from "react";
import { Clock3, Map, Snowflake } from "lucide-react";
import { dailyProgress, dailyPuzzle, freezeDaily, finishDaily, localDay, missionTitle, nextMidnight, readDailyGuest, writeDailyGuest } from "./dailyModel";
import type { Engagement } from "./engagement";
import { PuzzleForm } from "./PuzzleForm";
import { PracticeDebrief } from "./PracticeDebrief";
import type { PracticeJournal } from "./practiceJournal";

export function DailyChallenge({ named, progress, save, journal, saveNote }: {
  named: boolean;
  progress?: Engagement;
  save: (action: (entry?: Engagement) => Engagement) => Promise<void>;
  journal?: PracticeJournal;
  saveNote: (id: string, value: string) => Promise<boolean>;
}) {
  const [now, setNow] = useState(() => new Date());
  const [guest, setGuest] = useState(readDailyGuest);
  const entry = named ? progress : guest;
  const day = localDay(now);
  const { id, puzzle, trail, control } = dailyPuzzle(day);
  const { done, streak, canFreeze } = dailyProgress(entry, day);
  const seconds = Math.max(0, Math.ceil((nextMidnight(now).getTime() - now.getTime()) / 1000));
  const remaining = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    const sync = () => setGuest(readDailyGuest());
    window.addEventListener("storage", sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
    };
  }, []);
  function update(action: (current?: Engagement) => Engagement) {
    if (named) void save(action);
    else {
      const next = action({ ...guest, ...readDailyGuest() });
      writeDailyGuest(next);
      setGuest(next);
    }
  }
  return <article className="assessment entry-mission">
    <a className="back" href="#home">← На главную</a>
    <h1>Ежедневный вызов</h1>
    <div className="daily-meta">
      <span>{missionTitle(entry)}</span>
      <span>Серия · {streak} дн.</span>
      <span><Clock3 size={16} aria-hidden="true" /> Следующий через {remaining}</span>
    </div>
    <PuzzleForm key={day} puzzle={puzzle} solved={done} showExplanation={false} onSolved={() => {
      if (localDay(new Date()) === day) update((current) => finishDaily(current, day));
    }} />
    {done && <PracticeDebrief key={"debrief-" + day} entry={journal?.entries[id]} save={(value) => saveNote(id, value)}
      trail={trail} event={puzzle.log.join("\n")} control={control} />}
    {canFreeze && <button type="button" onClick={() => update((current) => freezeDaily(current, day))}>
      <Snowflake size={16} aria-hidden="true" /> Восстановить серию за один пропущенный день
    </button>}
    {entry?.frozenDay && <p>Заморозка серии использована.</p>}
    <p><a className="action-link" href="#tree"><Map size={16} aria-hidden="true" /> Открыть карту навыков</a></p>
  </article>;
}
