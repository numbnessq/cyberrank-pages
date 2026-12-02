import { useState } from "react";
import { FileUp, Archive } from "lucide-react";
import {
  backup,
  parsePack,
  restore,
  toFile,
  removeModule,
  type Library,
} from "./library";
import type { Lesson } from "./course";
type Candidate =
  | { kind: "pack"; items: Lesson[] }
  | { kind: "restore"; state: Library; previous: string };
export function Materials({
  library,
  update,
}: {
  library: Library;
  update: (fn: (v: Library) => Library) => Promise<Library>;
}) {
  const [removal, setRemoval] = useState("");
  const [preview, setPreview] = useState<Candidate | null>(null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function open(file?: File) {
    setMessage("");
    setPreview(null);
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > 8 * 1024 * 1024) throw Error("Файл превышает 8 МБ.");
      const v = JSON.parse(await file.text());
      if (v?.format === "cyberrank-backup")
        setPreview({
          kind: "restore",
          state: restore(v),
          previous: JSON.stringify(library),
        });
      else {
        const items = parsePack(v, library.modules);
        if (!items.length) throw Error("В пакете нет занятий.");
        setPreview({ kind: "pack", items });
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Ошибка чтения JSON.");
    } finally {
      setBusy(false);
    }
  }
  async function apply() {
    if (!preview || busy) return;
    setBusy(true);
    try {
      await update((current) => {
        if (preview.kind === "restore") {
          if (JSON.stringify(current) !== preview.previous)
            throw Error("Профиль изменился. Откройте копию ещё раз.");
          return { ...preview.state, progressResetId: current.progressResetId };
        }
        const items = parsePack(
          { version: 1, modules: preview.items },
          current.modules,
        );
        return { ...current, modules: [...current.modules, ...items] };
      });
      setMessage(
        preview.kind === "restore"
          ? "Копия восстановлена."
          : "Занятия добавлены в Академию и дерево навыков.",
      );
      setPreview(null);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Ошибка сохранения.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Импорт материалов</h1>
      <div className="archive-grid">
        <section>
          <FileUp />
          <h2>Локальная библиотека</h2>
          <p>
            Загрузите пакет занятий или резервную копию CyberRank. Перед
            сохранением появится предпросмотр.
          </p>
          <label>
            Выбрать JSON
            <input
              type="file"
              accept=".json,application/json"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void open(f);
              }}
            />
          </label>
          <a href="./example-module.json" download>
            Скачать пример модуля
          </a>
        </section>
        <section>
          <Archive />
          <h2>Резервная копия</h2>
          <p>
            Позывной, результаты диагностики, пройденные занятия и локальные
            модули в одном файле.
          </p>
          <button
            onClick={() => toFile(backup(library), "CyberRank-backup.json")}
          >
            Скачать копию
          </button>
        </section>
      </div>
      {preview && (
        <section className="review-round">
          <h2>
            {preview.kind === "pack"
              ? "Предпросмотр занятий"
              : "Восстановление профиля"}
          </h2>
          {preview.kind === "pack" ? (
            <ul>
              {preview.items.map((l) => (
                <li key={l.id}>
                  {l.track} · {l.title}
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Текущий профиль и библиотека будут заменены. В копии:{" "}
              {preview.state.profile.name || "Рекрут"}, подтверждено навыков —{" "}
              {preview.state.profile.completed.length}, локальных занятий —{" "}
              {preview.state.modules.length}.
            </p>
          )}
          <button className="primary" disabled={busy} onClick={apply}>
            {preview.kind === "pack"
              ? "Добавить занятия"
              : "Заменить профиль и библиотеку"}
          </button>{" "}
          <button disabled={busy} onClick={() => setPreview(null)}>
            Отмена
          </button>
        </section>
      )}
      <p role="status">{message}</p>
      {library.modules.length > 0 && (
        <section>
          <h2>Мои материалы</h2>
          {library.modules.map((l) => (
            <div className="module-row" key={l.id}>
              <span>{l.title}</span>
              {library.profile.completed.includes(l.id) ? (
                <small>Прогресс сохранён</small>
              ) : library.modules.some((m) => m.requires === l.id) ? (
                <small>Есть зависимости</small>
              ) : removal === l.id ? (
                <>
                  <button
                    onClick={async () => {
                      try {
                        await update((v) => removeModule(v, l.id));
                        setMessage("Модуль удалён.");
                      } catch (e) {
                        setMessage(String(e));
                      }
                      setRemoval("");
                    }}
                  >
                    Подтвердить удаление
                  </button>
                  <button onClick={() => setRemoval("")}>Отмена</button>
                </>
              ) : (
                <button onClick={() => setRemoval(l.id)}>Удалить</button>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  );
}
