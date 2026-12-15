import { albumPassed } from "./contracts/album.ts";
import { growth } from "./studio/progress.ts";
import { lessons, tracks, type Track } from "./course.ts";
import { cases } from "./casework.ts";
import { careerCases } from "./careers.ts";
import { inputLabs } from "./inputLabs.ts";
import { linuxLabs } from "./linuxLab.ts";
import { policyLabs } from "./policyLabs.ts";
import { reviewLabs } from "./reviewLabs.ts";
import { contracts } from "./contracts/content.ts";
import { replay } from "./contracts/engine.ts";
import type { Profile } from "./model.ts";

export const scoringLabs: { id: string; track: Track }[] = [
  ...linuxLabs.map((lab) => ({ id: lab.id, track: "SYS" as const })),
  ...cases.map((lab) => ({ id: lab.id, track: lab.track as Track })),
  ...careerCases.map((lab) => ({ id: lab.id, track: lab.track as Track })),
  ...inputLabs,
  ...policyLabs.map((lab) => ({ id: lab.id, track: "OFF" as const })),
  ...reviewLabs.map((lab) => ({ id: lab.id, track: "WEB" as const })),
];

const practiceFor: Readonly<Partial<Record<string, string>>> = {
  linux: "linux-file-preservation",
  tcp: "network-observation",
  logs: "soc-session",
  cidr: "network-subnet-plan",
  rights: "linux-file-permissions",
  http: "web-trace-reading",
  "off-http-evidence": "lab-http-evidence",
  "off-session": "lab-session-policy",
  "off-access-matrix": "lab-access-policy",
  "off-workflow": "lab-workflow-policy",
  "web-audit-tests": "review-document-policy",
  "owasp-a10": "review-publication-failure",
};

export const scoringWeights = { knowledge: 55, practice: 30, retention: 15 };
const gates = [
  { cap: 49, practice: 20, retention: 10 },
  { cap: 69, practice: 50, retention: 35 },
  { cap: 89, practice: 80, retention: 60 },
];

// A transfer check supplies alternate evidence for the same practice slot.
function hasPractice(p: Profile, id: string) {
  if (p.labBadges?.includes(id)) return true;
  if (id === "lab-access-policy" && albumPassed(p.album)) return true;
  if (!p.campaign) return false;
  const contract = contracts.find(c => c.assessment === id);
  const actions = contract && p.campaign?.[contract.id];
  return !!(actions && contract && replay(contract, actions).confirmed);
}

function mastered(p: Profile, id: string) {
  return p.completed.includes(id) && (p.reviews?.[id]?.streak ?? 0) >= 2;
}

export function knowledgeCredit(p: Profile, id: string) {
  if (!p.completed.includes(id)) return 0;
  const lab = practiceFor[id];
  if (p.placement?.includes(id) && !p.examConfirmed?.includes(id) && !(lab && hasPractice(p, lab))) return 0.5;
  return 1;
}

export function evidence(p: Profile, id: string) {
  const confirmed = p.completed.includes(id);
  const lab = practiceFor[id];
  const practice = lab && hasPractice(p, lab) ? 99 : 0;
  const retention = confirmed ? Math.min(2, p.reviews?.[id]?.streak ?? 0) * 49.5 : 0;
  const knowledge = knowledgeCredit(p, id) * 99;
  const weight = lab ? 100 : 70;
  const mastery = confirmed
    ? Math.round((knowledge * scoringWeights.knowledge + practice * scoringWeights.practice + retention * scoringWeights.retention) / weight)
    : 0;
  return { knowledge, practice, retention, mastery };
}

type Count = { done: number; total: number };
const ratio = ({ done, total }: Count) => total ? done / total : 0;

function coverage(p: Profile, track?: Track) {
  const topics = track ? lessons.filter((lesson) => lesson.track === track) : lessons;
  const labs = track ? scoringLabs.filter((lab) => lab.track === track) : scoringLabs;
  return {
    knowledge: { done: topics.reduce((sum, lesson) => sum + knowledgeCredit(p, lesson.id), 0), total: topics.length },
    practice: { done: labs.filter((lab) => hasPractice(p, lab.id)).length, total: labs.length },
    retention: { done: topics.filter((lesson) => mastered(p, lesson.id)).length, total: topics.length },
  };
}

function weighted(metrics: ReturnType<typeof coverage>) {
  return Math.round(99 * (
    scoringWeights.knowledge * ratio(metrics.knowledge) +
    scoringWeights.practice * ratio(metrics.practice) +
    scoringWeights.retention * ratio(metrics.retention)
  ) / 100);
}

export function ratings(p: Profile) {
  const metrics = coverage(p);
  const values = Object.fromEntries(
    (Object.keys(tracks) as Track[]).map((track) => [track, weighted(coverage(p, track))]),
  ) as Record<Track, number>;
  const limit = gates.map(({ cap, practice, retention }) => ({
    cap,
    practiceLeft: Math.max(0, Math.ceil(metrics.practice.total * practice / 100) - metrics.practice.done),
    retentionLeft: Math.max(0, Math.ceil(metrics.retention.total * retention / 100) - metrics.retention.done),
  })).find((gate) => gate.practiceLeft > 0 || gate.retentionLeft > 0);
  const closed = contracts.filter(c => p.campaign?.[c.id] && replay(c, p.campaign[c.id]).done);
  const study = growth(p);
  const xp = (p.completed.length + closed.length + Number(albumPassed(p.album))) * 50 + study.xp;
  return { values, ovr: Math.min(weighted(metrics), limit?.cap ?? 99), metrics, limit, xp, level: 1 + Math.floor(xp / 100) };
}
