export type PracticeEntry = { doneAt: number; note?: string };
export type PracticeJournal = { version: 1; entries: Record<string, PracticeEntry> };

export function validPracticeJournal(value: unknown): value is PracticeJournal {
  if (!value || typeof value !== "object") return false;
  const journal = value as PracticeJournal;
  if (journal.version !== 1 || !journal.entries || typeof journal.entries !== "object" || Array.isArray(journal.entries)) return false;
  const entries = Object.entries(journal.entries);
  return entries.length <= 160 && entries.every(([id, entry]) => /^[a-z0-9][a-z0-9-]{0,80}$/.test(id) &&
    entry && Number.isSafeInteger(entry.doneAt) && entry.doneAt >= 0 && entry.doneAt <= 8.64e15 &&
    (entry.note === undefined || (typeof entry.note === "string" && entry.note.length <= 1200)));
}

export function writePractice(journal: PracticeJournal | undefined, id: string, now: number, draft?: string): PracticeJournal {
  const previous = journal?.entries[id];
  if (journal && previous && draft === undefined) return journal;
  if (journal && !previous && Object.keys(journal.entries).length >= 160) return journal;
  return {
    version: 1,
    entries: { ...journal?.entries, [id]: { doneAt: previous?.doneAt ?? now,
      ...(draft === undefined ? previous?.note ? { note: previous.note } : {} : { note: draft.trim().slice(0, 1200) }) } },
  };
}

export function exportPracticeNotes(journal: PracticeJournal | undefined, title: (id: string) => string) {
  const sections = Object.entries(journal?.entries ?? {}).filter(([, entry]) => entry.note)
    .sort(([, a], [, b]) => b.doneAt - a.doneAt)
    .map(([id, entry]) => "## " + title(id) + "\n\n" + entry.note!.split(/\r?\n/).map((line) => "> " + line).join("\n"));
  return ["# Мои разборы CyberRank", ...sections].join("\n\n") + "\n";
}
