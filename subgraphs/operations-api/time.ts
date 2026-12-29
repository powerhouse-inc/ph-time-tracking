import type { TimesheetState } from "../../document-models/timesheet/index.js";
import type { TimetrackingWorkspaceState } from "../../document-models/timetracking-workspace/index.js";

/** A logged entry with the names of its project and client. */
export interface EnrichedEntry {
  entryId: string;
  timesheetId: string;
  ownerAddress: string | null;
  entryLocalId: string;
  description: string;
  projectId: string | null;
  projectName: string | null;
  projectColor: string | null;
  clientId: string | null;
  clientName: string | null;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  billable: boolean;
  tags: string[];
  day: string;
  week: string;
  month: string;
  year: number;
}

/** ISO-8601 week label (UTC), e.g. "2026-W24". */
export function isoWeek(iso: string): string {
  const src = new Date(iso);
  const date = new Date(
    Date.UTC(src.getUTCFullYear(), src.getUTCMonth(), src.getUTCDate()),
  );
  const dayNum = (date.getUTCDay() + 6) % 7; // Mon = 0
  date.setUTCDate(date.getUTCDate() - dayNum + 3); // Thursday of this week
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3);
  const week =
    1 +
    Math.round((date.getTime() - firstThursday.getTime()) / (7 * 86_400_000));
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export interface Range {
  /** The first moment that counts, and the first that doesn't any more. */
  from?: string | null;
  to?: string | null;
}

/** Entries that start in the range, oldest first. Days and weeks are in UTC. */
export function timeEntries(
  sheets: readonly { id: string; state: TimesheetState }[],
  workspace: Pick<TimetrackingWorkspaceState, "projects" | "clients"> | null,
  { from, to }: Range = {},
): EnrichedEntry[] {
  const first = from ? Date.parse(from) : -Infinity;
  const end = to ? Date.parse(to) : Infinity;
  const projects = new Map(workspace?.projects.map((p) => [p.id, p]));
  const clients = new Map(workspace?.clients.map((c) => [c.id, c]));
  return sheets
    .flatMap(({ id, state }) =>
      state.entries
        .filter((entry) => {
          const start = Date.parse(entry.start);
          return start >= first && start < end;
        })
        .map((entry): EnrichedEntry => {
          const project = projects.get(entry.projectId ?? "");
          const client = clients.get(project?.clientId ?? "");
          const start = new Date(entry.start);
          const day = start.toISOString().slice(0, 10);
          return {
            entryId: `${id}:${entry.id}`,
            timesheetId: id,
            ownerAddress: state.ownerAddress ?? null,
            entryLocalId: entry.id,
            description: entry.description,
            projectId: entry.projectId ?? null,
            projectName: project?.name ?? null,
            projectColor: project?.color ?? null,
            clientId: client?.id ?? null,
            clientName: client?.name ?? null,
            startTime: entry.start,
            endTime: entry.end,
            durationSeconds: Math.max(
              0,
              Math.round((Date.parse(entry.end) - start.getTime()) / 1000),
            ),
            billable: entry.billable,
            tags: [...entry.tags],
            day,
            week: isoWeek(entry.start),
            month: day.slice(0, 7),
            year: start.getUTCFullYear(),
          };
        }),
    )
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
}

interface Bucket {
  durationSeconds: number;
  billableSeconds: number;
}

function addTo(map: Map<string, Bucket>, key: string, e: EnrichedEntry): void {
  const b = map.get(key) ?? { durationSeconds: 0, billableSeconds: 0 };
  b.durationSeconds += e.durationSeconds;
  if (e.billable) b.billableSeconds += e.durationSeconds;
  map.set(key, b);
}

export function summaryByDay(
  entries: EnrichedEntry[],
): { day: string; durationSeconds: number; billableSeconds: number }[] {
  const map = new Map<string, Bucket>();
  for (const e of entries) addTo(map, e.day, e);
  return [...map.entries()]
    .map(([day, b]) => ({ day, ...b }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

export function summaryByProject(entries: EnrichedEntry[]): {
  projectId: string | null;
  projectName: string | null;
  color: string | null;
  durationSeconds: number;
  billableSeconds: number;
}[] {
  const map = new Map<string, Bucket>();
  const meta = new Map<
    string,
    {
      projectId: string | null;
      projectName: string | null;
      color: string | null;
    }
  >();
  for (const e of entries) {
    const key = e.projectId ?? "__none__";
    addTo(map, key, e);
    if (!meta.has(key)) {
      meta.set(key, {
        projectId: e.projectId,
        projectName: e.projectName,
        color: e.projectColor,
      });
    }
  }
  return [...map.entries()]
    .map(([key, b]) => ({ ...meta.get(key)!, ...b }))
    .sort((a, b) => b.durationSeconds - a.durationSeconds);
}

export function summaryByClient(entries: EnrichedEntry[]): {
  clientId: string | null;
  clientName: string | null;
  durationSeconds: number;
  billableSeconds: number;
}[] {
  const map = new Map<string, Bucket>();
  const meta = new Map<
    string,
    { clientId: string | null; clientName: string | null }
  >();
  for (const e of entries) {
    const key = e.clientId ?? "__none__";
    addTo(map, key, e);
    if (!meta.has(key)) {
      meta.set(key, { clientId: e.clientId, clientName: e.clientName });
    }
  }
  return [...map.entries()]
    .map(([key, b]) => ({ ...meta.get(key)!, ...b }))
    .sort((a, b) => b.durationSeconds - a.durationSeconds);
}

/** `nameByAddress` has lower-case addresses: they are written both ways. */
export function summaryByMember(
  entries: EnrichedEntry[],
  nameByAddress: Map<string, string>,
): {
  address: string | null;
  name: string | null;
  durationSeconds: number;
  billableSeconds: number;
}[] {
  const map = new Map<string, Bucket>();
  for (const e of entries) addTo(map, e.ownerAddress?.toLowerCase() ?? "", e);
  return [...map.entries()]
    .map(([address, b]) => ({
      address: address || null,
      name: nameByAddress.get(address) ?? null,
      ...b,
    }))
    .sort((a, b) => b.durationSeconds - a.durationSeconds);
}
