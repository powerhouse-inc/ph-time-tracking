/** A person's entries, as the list and the timer's suggestions show them. */
import type { TimeEntry } from "document-models/timesheet";
import type { Details, TimeLog } from "./api.js";
import { localDayKey } from "./time.js";
import { toast } from "./toast.js";

const sameWork = ({ description, projectId, billable, tags }: Details) =>
  JSON.stringify([description, projectId ?? "", billable, [...tags].sort()]);

const newestFirst = (a: TimeEntry, b: TimeEntry) =>
  Date.parse(b.start) - Date.parse(a.start);

export interface Day {
  key: string;
  entries: TimeEntry[];
  /** Entries for the same work, together; most have one. */
  groups: TimeEntry[][];
}

/** The days with entries, newest first. */
export function daysOf(entries: readonly TimeEntry[]): Day[] {
  const days = Map.groupBy([...entries].sort(newestFirst), (entry) =>
    localDayKey(new Date(entry.start)),
  );
  return [...days].map(([key, own]) => ({
    key,
    entries: own,
    groups: [...Map.groupBy(own, sameWork).values()],
  }));
}

/** What the person did lately and could be doing again, newest first, one of each. */
export function recentWork(
  entries: readonly TimeEntry[],
  typed: string,
  most = 8,
): TimeEntry[] {
  const words = typed.trim().toLowerCase();
  const seen = new Set<string>();
  const recent: TimeEntry[] = [];
  for (const entry of [...entries].sort(newestFirst)) {
    if (recent.length === most) break;
    if (!entry.description || seen.has(sameWork(entry))) continue;
    if (!entry.description.toLowerCase().includes(words)) continue;
    seen.add(sameWork(entry));
    recent.push(entry);
  }
  return recent;
}

/** Every tag in use, in alphabetical order. */
export const tagsIn = (
  sheets: readonly { entries: readonly Pick<TimeEntry, "tags">[] }[],
): string[] =>
  [
    ...new Set(sheets.flatMap((s) => s.entries.flatMap((entry) => entry.tags))),
  ].sort((a, b) => a.localeCompare(b));

/** Deletes entries at once, and offers them back for a moment. */
export async function removeEntries(
  log: TimeLog,
  entries: readonly TimeEntry[],
) {
  await log.remove(entries);
  toast(
    entries.length === 1
      ? "Time entry deleted"
      : `${entries.length} time entries deleted`,
    { action: { label: "Undo", run: () => log.restore(entries) } },
  );
}
