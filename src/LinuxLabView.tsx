import { useState, type FormEvent } from "react";
import { Terminal } from "lucide-react";
import { initialFs, initialPermissionsFs, permissionsSolved, run, solved } from "./linuxLab";
export function LinuxLabView({
  credited,
  record,
  permissions = false,
}: {
  credited: boolean;
  record: () => Promise<boolean>;
  permissions?: boolean;
}) {
  const [fs, setFs] = useState(permissions ? initialPermissionsFs : initialFs),
    [lines, setLines] = useState<string[]>([]),
    [input, setInput] = useState(""),
    [status, setStatus] = useState(""),
    [hint, setHint] = useState(false);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    const result = run(fs, input);
    setFs(result.state);
    setLines((v) => [...v.slice(-58), "$ " + input, result.text]);
    setInput("");
    setStatus("");
  }
  return (
    <>
      <article className="assessment">
        <small>SYS · Linux</small>
        <h2>{permissions ? "Настроить права на журнал" : "Сохранить копию журнала"}</h2>
        {permissions ? <p>
          У файла <code>incident.log</code> в текущем каталоге слишком широкие права.
          Владелец должен читать и менять файл, группа — только читать, остальные — не иметь доступа.
          Посмотрите исходный режим через <code>ls -l</code> и измените его командой <code>chmod</code>.
        </p> : <p>
          Создайте каталог <code>/home/learner/evidence</code>. Скопируйте в
          него <code>/samples/event.log</code> под тем же именем. Исходный файл
          должен сохраниться. Команда <code>help</code> покажет доступные
          команды.
        </p>}
        <div className="practice-console">
          <Terminal size={18} /> <small>Учебный терминал</small>
          <pre aria-live="polite">{lines.join("\n")}</pre>
          <form onSubmit={submit}>
            <label>
              {fs.cwd} ${" "}
              <input
                aria-label="Команда терминала"
                value={input}
                maxLength={300}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setInput(e.target.value)}
              />
            </label>
            <button>Выполнить</button>
          </form>
        </div>
        <div className="lab-actions">
          <button
            className="primary"
            onClick={async () => {
              if (!(permissions ? permissionsSolved(fs) : solved(fs)))
                setStatus(
                  permissions
                    ? "Проверьте все три тройки режима через ls -l: владелец, группа, остальные."
                    : "Копия ещё не найдена по нужному пути. Проверьте имя и каталог.",
                );
              else if (await record())
                setStatus(permissions
                  ? "Проверено: владелец читает и пишет, группа читает, остальные не имеют доступа."
                  : "Проверено: исходный файл и копия совпадают.");
            }}
          >
            Проверить результат
          </button>
          <button onClick={() => setHint(!hint)}>Подсказка</button>
        </div>
        {hint && (permissions ? <p>
          Для каждой тройки сложите 4 за чтение, 2 за запись и 1 за выполнение.
          Передайте полученные три цифры и имя файла команде chmod.
        </p> : (
          <p>
            Начните с pwd. Создайте каталог командой mkdir, затем передайте
            команде cp путь источника и каталог назначения.
          </p>
        ))}
        <p role="status">{status}</p>
        {credited && <b>{permissions ? "Практикум зачтён · Права Linux" : "Практикум зачтён · Linux CLI"}</b>}
      </article>
    </>
  );
}
