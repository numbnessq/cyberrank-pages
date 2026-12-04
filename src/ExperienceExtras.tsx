import { useRef, useState } from "react";
import { dailyProgress, localDay, missionTitle, readDailyGuest } from "./dailyModel";
import type { Profile } from "./model";
import { remindersEnabled, setReminders } from "./pwa";
import "./electives.css";

const publicSite = "https://numbnessq.github.io/cyberrank-pages/";

export function ShareAchievement({ profile }: { profile: Profile }) {
  const image = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const progress = profile.name ? profile.engagement : readDailyGuest();
  const streak = dailyProgress(progress, localDay(new Date())).streak;
  async function download() {
    if (!image.current || busy) return;
    setBusy(true);
    try {
      const { toPng } = await import("html-to-image");
      const link = document.createElement("a");
      link.download = "cyberrank-achievement.png";
      link.href = await toPng(image.current, { pixelRatio: 2, backgroundColor: "#191b1d" });
      link.click();
      setNotice("");
    } catch { setNotice("Не удалось создать изображение."); }
    finally { setBusy(false); }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(publicSite);
      setNotice("Ссылка скопирована.");
    } catch { setNotice("Скопируйте ссылку вручную: " + publicSite); }
  }
  return <section className="achievement-share" aria-labelledby="share-title">
    <h2 id="share-title">Поделиться достижением</h2>
    <article ref={image} className="achievement-preview" aria-label="Анонимная карточка достижения">
      <img src="./kitsune-mask.jpg" alt="" />
      <div>
        <p>CyberRank</p>
        <h3>{missionTitle(progress)}</h3>
        <dl><div><dt>Серия</dt><dd>{streak} дн.</dd></div><div><dt>Освоенные навыки</dt><dd>{profile.completed.length}</dd></div></dl>
      </div>
    </article>
    <div className="archive-actions">
      <button disabled={busy} onClick={() => void download()}>Скачать карточку PNG</button>
      <button onClick={() => void copy()}>Скопировать ссылку на сайт</button>
    </div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function ReminderSettings() {
  const [enabled, setEnabled] = useState(remindersEnabled);
  const [notice, setNotice] = useState("");
  return <section className="progress-reset">
    <h2>Ежедневное напоминание</h2>
    <p>По вашему разрешению браузер покажет одно напоминание в день, когда открыт CyberRank и вызов ещё не выполнен.</p>
    <button onClick={async () => {
      const next = await setReminders(!enabled);
      setNotice(!enabled && !next ? "Браузер не разрешил уведомления." : next ? "Напоминания включены." : "Напоминания выключены.");
      setEnabled(next);
    }}>{enabled ? "Выключить напоминание" : "Разрешить напоминание"}</button>
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function About() {
  return <article className="assessment entry-mission">
    <h1>О проекте</h1>
    <p>CyberRank — русскоязычный тренажёр по кибербезопасности. Уроки и задачи используют учебные данные, а ответы проверяются прямо в браузере.</p>
    <p>Зачёты и рейтинг помогают отслеживать самостоятельную практику. Для профессиональной сертификации нужны отдельные процедуры оценки.</p>
    <p>Прогресс и заметки хранятся на устройстве. Резервную копию можно создать в разделе импорта материалов. Карточка достижения содержит звание, серию и число освоенных навыков.</p>
    <p>После первого онлайн-запуска поддерживаемый браузер сохраняет учебную сборку для работы без сети. Ссылки на внешние источники требуют подключения.</p>
    <p>Условия открытой лицензии ждут решения владельца проекта.</p>
    <a className="action-link" href="https://github.com/numbnessq/cyberrank-pages/blob/source/RIGHTS.md">Статус прав на использование</a>
  </article>;
}
