import { activeTitle, rank } from "./specialties";
import { useRef, useState, type CSSProperties } from "react";
import { Download, Pencil } from "lucide-react";
import { ratings, type Profile } from "./model";
import { tracks } from "./course";
import { directions } from "./directions";
import { frames, frameFor } from "./collection";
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
          <img src="./fox.jpg" alt="Бронзовая маска лиса" />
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
          <span>{p.specialization ? activeTitle(p) : "Карта специалиста"}</span>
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
