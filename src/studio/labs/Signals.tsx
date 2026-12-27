import { useState } from "react";
import { Bell } from "lucide-react";
import { evaluate, shifts } from "./monitor";
import type { LabProps } from "./track";

export function Signals({ step, complete }: LabProps) {
  const [threshold, count] = useState(step ? 2 : 1),
    [minutes, span] = useState(step === 0 ? 15 : step === 1 ? 12 : 5),
    [checked, test] = useState(false);
  const { rows, falseAlarms, missed } = evaluate(
    shifts[step],
    threshold,
    minutes,
  );
  const good = !falseAlarms && !missed;
  return (
    <div className="rr-net rx-signals">
      <div className="rr-caption">
        <Bell /> Проверки принтеров · PAPER_EMPTY
      </div>
      <div className="rx-controls">
        <label>
          Порог · {threshold} сообщ.
          <input
            aria-label="Порог"
            type="range"
            min={1}
            max={4}
            value={threshold}
            onChange={(e) => {
              count(Number(e.target.value));
              test(false);
            }}
          />
        </label>
        <label>
          Окно · {minutes} мин
          <input
            aria-label="Окно"
            type="range"
            min={1}
            max={15}
            disabled={step === 0}
            value={minutes}
            onChange={(e) => {
              span(Number(e.target.value));
              test(false);
            }}
          />
        </label>
        <button
          className="rr-go"
          onClick={() => {
            test(true);
            if (good) complete();
          }}
        >
          Сверить со сменой
        </button>
      </div>
      <div className="rx-watch">
        <div className="rx-line">
          <b>Принтер</b>
          <div>
            {[0, 5, 10, 15].map((n) => (
              <small key={n}>10:{String(n).padStart(2, "0")}</small>
            ))}
          </div>
          <b>Дежурный</b>
        </div>
        {rows.map((r) => (
          <div key={r.device} className="rx-line">
            <span>{r.device}</span>
            <div
              className="rx-track"
              aria-label={"Минуты " + r.minutes.join(", ")}
            >
              {r.hit !== undefined && (
                <i
                  style={{
                    left: (Math.max(0, r.hit - minutes) / 15) * 100 + "%",
                    width: (Math.min(minutes, r.hit) / 15) * 100 + "%",
                  }}
                />
              )}
              {r.minutes.map((m) => (
                <span
                  className={m === r.hit ? "rx-hit" : ""}
                  key={m}
                  style={{ left: (m / 15) * 100 + "%" }}
                  title={"10:" + String(m).padStart(2, "0")}
                >
                  {m}
                </span>
              ))}
            </div>
            <span>
              {r.needed ? "Выезжал" : "Не нужен"}
              <small
                className={
                  checked ? (r.needed === r.fired ? "rx-good" : "rx-bad") : ""
                }
              >
                {r.fired ? "Сигнал" : "Тишина"}
              </small>
            </span>
          </div>
        ))}
      </div>
      <small className="rx-caption">
        Число в кружке — минута после 10:00. Закрашено первое срабатывание.
      </small>
      <div role="status" className={checked && good ? "rr-ok" : "rr-hint"}>
        {!checked
          ? "Сравни сигналы с выездами дежурного. Измени настройки и проверь правило."
          : good
            ? [
                "Одиночное сообщение отделилось от повторных. Все нужные выезды обнаружены.",
                "Окно покрывает повторы с разницей до четырёх минут. Два далёких события больше не объединяются.",
                "Правило совпало с решениями этой смены. На следующей выборке проверь его заново.",
              ][step]
            : "Ложных тревог " +
              falseAlarms +
              ", пропусков " +
              missed +
              ". " +
              (missed
                ? "Посмотри, сколько минут прошло между событиями пропущенного принтера."
                : "Проверь, где объединились редкие или одиночные сообщения.")}
      </div>
    </div>
  );
}
