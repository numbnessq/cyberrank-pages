import { lazy, Suspense, useState } from "react";
import { cases } from "./casework";
import { labId, linuxLabs, permissionsLabId } from "./linuxLab";
import { LinuxLabView } from "./LinuxLabView";
import { CaseView } from "./CaseView";
import { inputLabs } from "./inputLabs";
import { InputLabView } from "./InputLabView";
import { reviewLabs } from "./reviewLabs";
import { ReviewLabView } from "./ReviewLabView";
export const localPracticeId = "local-practice";
const LocalPractice = lazy(() => import("./LocalPractice").then((module) => ({ default: module.LocalPractice })));
export function LabHub({
  badges,
  record,
  initialId = labId,
}: {
  badges: string[];
  record: (id: string) => Promise<boolean>;
  initialId?: string;
}) {
  const [id, setId] = useState(initialId),
    c = cases.find((c) => c.id === id);
  const inputLab = inputLabs.find((item) => item.id === id);
  const reviewLab = reviewLabs.find((item) => item.id === id);
  return (
    <>
      <h1>Лаборатории</h1>
      <div className="lab-switch" aria-label="Выбор практикума">
        {[
          ...linuxLabs.map((lab) => [lab.id, lab.name]),
          ...inputLabs.map((lab) => [lab.id, lab.name]),
          ...reviewLabs.map((lab) => [lab.id, lab.name]),
          ...cases.map((c) => [
            c.id,
            c.track === "NET" ? "Сетевой трафик" : "Журнал SOC",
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
      {id === localPracticeId ? (
        <Suspense fallback={<p role="status">Загрузка заданий…</p>}><LocalPractice /></Suspense>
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
    </>
  );
}
