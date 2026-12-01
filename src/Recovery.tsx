import { useState } from "react";
import { restore, type Library } from "./library";
export function Recovery({
  recover,
}: {
  recover: (lib: Library) => Promise<void>;
}) {
  const [candidate, setCandidate] = useState<Library | null>(null),
    [status, setStatus] = useState("");
  return (
    <article className="assessment">
      <h1>Восстановление профиля</h1>
      <p>
        Не удалось открыть сохранение. Выберите ранее экспортированную резервную
        копию CyberRank.
      </p>
      <label className="case-field">
        Файл резервной копии
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            setStatus("");
            setCandidate(null);
            if (!file) return;
            try {
              if (file.size > 8388608) throw Error("Файл превышает 8 МБ.");
              setCandidate(restore(JSON.parse(await file.text())));
            } catch (err) {
              setStatus(String(err));
            }
          }}
        />
      </label>
      {candidate && (
        <>
          <p>
            {candidate.profile.name || "Рекрут"} · подтверждено тем:{" "}
            {candidate.profile.completed.length}
          </p>
          <button
            onClick={async () => {
              try {
                await recover(candidate);
              } catch (err) {
                setStatus(String(err));
              }
            }}
          >
            Восстановить эту копию
          </button>
        </>
      )}
      <p role="status">{status}</p>
    </article>
  );
}
