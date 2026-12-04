import { lazy, Suspense, useState } from "react";
import { cases } from "./casework";
import { labId, linuxLabs, permissionsLabId } from "./linuxLab";
import { LinuxLabView } from "./LinuxLabView";
import { CaseView } from "./CaseView";
import { inputLabs } from "./inputLabs";
import { InputLabView } from "./InputLabView";
import { reviewLabs } from "./reviewLabs";
import { ReviewLabView } from "./ReviewLabView";
import { PracticeDebrief } from "./PracticeDebrief";
import type { PracticeJournal } from "./practiceJournal";
import { accessRoomId } from "./AccessRoom";
export const localPracticeId = "local-practice";
const LocalPractice = lazy(() => import("./LocalPractice").then((module) => ({ default: module.LocalPractice })));
export function LabHub({
  badges,
  record,
  initialId = labId,
  initialExercise,
  focused = false,
  journal,
  saveNote,
}: {
  badges: string[];
  record: (id: string) => Promise<boolean>;
  initialId?: string;
  initialExercise?: string;
  focused?: boolean;
  journal?: PracticeJournal;
  saveNote: (id: string, note: string) => Promise<boolean>;
}) {
  const knownIds = [localPracticeId, ...[linuxLabs, inputLabs, reviewLabs, cases].flatMap((items) => items.map(({ id }) => id))];
  const [id, setId] = useState(knownIds.includes(initialId) ? initialId : labId),
    c = cases.find((c) => c.id === id);
  const inputLab = inputLabs.find((item) => item.id === id);
  const reviewLab = reviewLabs.find((item) => item.id === id);
  return (
    <>
      {!focused && <><h1>Лаборатории</h1>
      <p><a className="action-link" href={"#" + accessRoomId}>Комната 1. Чей это объект?</a></p>
      <div className="lab-switch" aria-label="Выбор практикума">
        {[
          ...linuxLabs.map((lab) => [lab.id, lab.name]),
          ...inputLabs.map((lab) => [lab.id, lab.name]),
          ...reviewLabs.map((lab) => [lab.id, lab.name]),
          ...cases.map((c) => [
            c.id,
            c.menuLabel ?? (c.track === "NET" ? "Сетевой трафик" : "Журнал SOC"),
          ]),
          [localPracticeId, "Локальные задания"],
        ].map(([key, name]) => (
          <button
            aria-pressed={id === key}
            key={key}
            onClick={() => setId(key)}
          >
            {name}
            {badges.includes(key) ? " ✓" : ""}
          </button>
        ))}
      </div>
      </>}
      {id === localPracticeId ? (
        <Suspense fallback={<p role="status">Загрузка заданий…</p>}><LocalPractice initialExercise={initialExercise} /></Suspense>
      ) : c ? (
        <CaseView
          key={id}
          c={c}
          credited={badges.includes(id)}
          record={() => record(id)}
        />
      ) : inputLab ? (
        <InputLabView key={id} lab={inputLab} credited={badges.includes(id)} record={() => record(id)} />
      ) : reviewLab ? (
        <ReviewLabView key={id} lab={reviewLab} credited={badges.includes(id)} record={() => record(id)} />
      ) : (
        <LinuxLabView
          key={id}
          permissions={id === permissionsLabId}
          credited={badges.includes(id)}
          record={() => record(id)}
        />
      )}
      {id !== localPracticeId && badges.includes(id) && <PracticeDebrief key={"debrief-" + id}
        entry={journal?.entries[id]} save={(note) => saveNote(id, note)}
        trail={c?.explain ?? inputLab?.explanation ?? reviewLab?.explanation ??
          "Сверили исходное состояние, выполнили учебную операцию и проверили состояние виртуальной файловой системы."}
        event={c?.events.join("\n") ?? inputLab?.evidence ??
          reviewLab?.checks.map(({ id, fixture, expected }) => id + " · " + fixture + " → " + expected).join("\n") ??
          "Учебная проверка: ожидаемое состояние файловой системы подтверждено."}
        control={c?.check ?? (reviewLab ? "Проверьте штатные и запрещённые действия и отсутствие нежелательного изменения."
          : "Сверьте итоговый результат с требованием и повторите проверку на другом входном наборе.")} />}
    </>
  );
}
