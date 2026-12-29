/** The arithmetic of the reports: which entries count, and how they add up. */
import type { TimeEntry } from "document-models/timesheet";
import type {
  Client,
  Member,
  Project,
} from "document-models/timetracking-workspace";
import { sameAddress, shortAddress } from "./address.js";
import { colorFor, NEUTRAL } from "./colors.js";
import type { Sheet, Workspace } from "./read.js";
import {
  addDays,
  dayOf,
  formatDuration,
  localDayKey,
  percent,
  secondsOf,
  startOfWeek,
} from "./time.js";

/** An entry with everything a report says about it. */
export interface Row extends TimeEntry {
  sheetId: string;
  owner: string;
  person: string;
  project: Project | undefined;
  client: Client | undefined;
  seconds: number;
  /** What the time is worth: nothing unless it is billable and its project has a rate. */
  amount: number;
}

export function rowsOf(
  sheets: readonly Pick<Sheet, "id" | "ownerAddress" | "entries">[],
  {
    projects,
    clients,
    members,
    otherNames,
  }: Pick<Workspace, "projects" | "clients" | "members" | "otherNames">,
): Row[] {
  const projectOf = new Map(projects.map((p) => [p.id, p]));
  const clientOf = new Map(clients.map((c) => [c.id, c]));
  return sheets
    .flatMap((sheet) => {
      const owner = sheet.ownerAddress?.toLowerCase() ?? "";
      const person =
        members.find((m: Member) => sameAddress(m.address, owner))?.name ??
        otherNames?.get(owner) ??
        (owner ? shortAddress(owner) : "Nobody");
      return sheet.entries.map((entry): Row => {
        const project = projectOf.get(entry.projectId ?? "");
        const seconds = secondsOf(entry);
        return {
          ...entry,
          sheetId: sheet.id,
          owner,
          person,
          project,
          client: clientOf.get(project?.clientId ?? ""),
          seconds,
          amount: entry.billable
            ? (seconds / 3600) * (project?.hourlyRate ?? 0)
            : 0,
        };
      });
    })
    .sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
}

/** What entries can be rounded to, in minutes; 0 leaves them as they are. */
export const ROUNDINGS = [0, 5, 15, 30, 60] as const;

/** Each entry to the nearest so many minutes, as bills often have them. */
export function rounded(rows: readonly Row[], minutes: number): readonly Row[] {
  if (!minutes) return rows;
  const step = minutes * 60;
  return rows.map((row) => {
    const seconds = Math.round(row.seconds / step) * step;
    const amount = row.seconds && (row.amount * seconds) / row.seconds;
    return { ...row, seconds, amount };
  });
}

/* ---- periods ---- */

/** From a midnight up to, but without, another. */
export interface Range {
  from: Date;
  to: Date;
}

const month = (day: Date, by = 0) =>
  new Date(day.getFullYear(), day.getMonth() + by, 1);
const midnight = (day: Date) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate());

export const thisWeek = (day = new Date()): Range => ({
  from: startOfWeek(day),
  to: addDays(startOfWeek(day), 7),
});

export const PRESETS: { name: string; range: (today: Date) => Range }[] = [
  {
    name: "Today",
    range: (d) => ({ from: midnight(d), to: addDays(midnight(d), 1) }),
  },
  {
    name: "Yesterday",
    range: (d) => ({ from: addDays(midnight(d), -1), to: midnight(d) }),
  },
  { name: "This week", range: thisWeek },
  {
    name: "Last week",
    range: (d) => ({ from: addDays(startOfWeek(d), -7), to: startOfWeek(d) }),
  },
  {
    name: "This month",
    range: (d) => ({ from: month(d), to: month(d, 1) }),
  },
  {
    name: "Last month",
    range: (d) => ({ from: month(d, -1), to: month(d) }),
  },
  {
    name: "This year",
    range: (d) => ({
      from: new Date(d.getFullYear(), 0, 1),
      to: new Date(d.getFullYear() + 1, 0, 1),
    }),
  },
  {
    name: "Last year",
    range: (d) => ({
      from: new Date(d.getFullYear() - 1, 0, 1),
      to: new Date(d.getFullYear(), 0, 1),
    }),
  },
];

const sameRange = (a: Range, b: Range) =>
  +a.from === +b.from && +a.to === +b.to;

/** The days in a range. A day the clocks change on has 23 or 25 hours, hence the rounding. */
const daysIn = ({ from, to }: Range) => Math.round((+to - +from) / 864e5);

/** "This week", or the first and last day of a range without a name. */
export function rangeName(range: Range, today = new Date()): string {
  const preset = PRESETS.find((p) => sameRange(p.range(today), range));
  return preset?.name ?? rangeDates(range);
}

export const rangeDates = ({ from, to }: Range): string =>
  new Intl.DateTimeFormat([], { dateStyle: "medium" }).formatRange(
    from,
    addDays(to, -1),
  );

/** "2026-12-01-to-2026-12-31", for the name of a file. */
export const rangeKey = ({ from, to }: Range): string =>
  `${localDayKey(from)}-to-${localDayKey(addDays(to, -1))}`;

/** The range before or after one: whole months for whole months, else as many days. */
export function stepRange({ from, to }: Range, by: 1 | -1): Range {
  if (from.getDate() === 1 && to.getDate() === 1) {
    const months =
      (to.getFullYear() - from.getFullYear()) * 12 +
      to.getMonth() -
      from.getMonth();
    return { from: month(from, by * months), to: month(to, by * months) };
  }
  const days = by * daysIn({ from, to });
  return { from: addDays(from, days), to: addDays(to, days) };
}

/* ---- filters ---- */

export interface Filters {
  /** Ids; "" stands for entries without one. An empty list lets all through. */
  people: string[];
  clients: string[];
  projects: string[];
  tags: string[];
  billable: "all" | "yes" | "no";
}

export const NO_FILTERS: Filters = {
  people: [],
  clients: [],
  projects: [],
  tags: [],
  billable: "all",
};

const lets = (chosen: string[], has: readonly string[]) =>
  chosen.length === 0 ||
  (has.length ? has : [""]).some((h) => chosen.includes(h));

export function select(
  rows: readonly Row[],
  { from, to }: Range,
  filters: Filters,
): Row[] {
  return rows.filter((row) => {
    const at = Date.parse(row.start);
    return (
      at >= +from &&
      at < +to &&
      lets(filters.people, [row.owner]) &&
      lets(filters.clients, [row.client?.id ?? ""]) &&
      lets(filters.projects, [row.project?.id ?? ""]) &&
      lets(filters.tags, row.tags) &&
      (filters.billable === "all" ||
        row.billable === (filters.billable === "yes"))
    );
  });
}

/* ---- sums ---- */

export interface Sum {
  seconds: number;
  billable: number;
  amount: number;
}

export const sumOf = (rows: readonly Row[]): Sum =>
  rows.reduce(
    (sum, row) => ({
      seconds: sum.seconds + row.seconds,
      billable: sum.billable + (row.billable ? row.seconds : 0),
      amount: sum.amount + row.amount,
    }),
    { seconds: 0, billable: 0, amount: 0 },
  );

export type Grouping = "project" | "client" | "person" | "description";

export interface Group extends Sum {
  key: string;
  name: string;
  color: string;
  rows: Row[];
}

const IDENTITIES: Record<
  Grouping,
  (row: Row) => { key: string; name: string; color: string }
> = {
  project: ({ project }) =>
    project
      ? { key: project.id, name: project.name, color: project.color }
      : { key: "", name: "No project", color: NEUTRAL },
  client: ({ client }) =>
    client
      ? { key: client.id, name: client.name, color: colorFor(client.name) }
      : { key: "", name: "No client", color: NEUTRAL },
  person: ({ owner, person }) => ({
    key: owner,
    name: person,
    color: colorFor(person),
  }),
  description: ({ description }) => ({
    key: description,
    name: description || "No description",
    color: NEUTRAL,
  }),
};

export const GROUPINGS: readonly (readonly [Grouping, string])[] = [
  ["project", "Project"],
  ["client", "Client"],
  ["person", "Person"],
  ["description", "Description"],
];

/** What a group opens into. */
export const WITHIN: Record<Grouping, Grouping> = {
  project: "description",
  client: "project",
  person: "project",
  description: "person",
};

/** The rows by what they are for, the longest first. */
export function groupsOf(rows: readonly Row[], by: Grouping): Group[] {
  const groups = Map.groupBy(rows, (row) => IDENTITIES[by](row).key);
  return [...groups.values()]
    .map((own) => ({ ...IDENTITIES[by](own[0]!), ...sumOf(own), rows: own }))
    .sort((a, b) => b.seconds - a.seconds);
}

export interface Bar extends Sum {
  from: Date;
  label: string;
}

/** The range cut into bars: days, or weeks or months when those would be too many. */
export function barsOf(rows: readonly Row[], range: Range): Bar[] {
  const days = daysIn(range);
  const [step, start]: [(day: Date) => Date, (day: Date) => Date] =
    days <= 31
      ? [(day) => addDays(day, 1), midnight]
      : days <= 190
        ? [(day) => addDays(day, 7), startOfWeek]
        : [(day) => month(day, 1), month];
  const byStart = Map.groupBy(rows, (row) =>
    localDayKey(start(new Date(row.start))),
  );
  const label = new Intl.DateTimeFormat(
    [],
    days <= 7
      ? { weekday: "short", day: "numeric" }
      : days <= 31
        ? { day: "numeric" }
        : days <= 190
          ? { month: "short", day: "numeric" }
          : { month: "short" },
  );
  const bars: Bar[] = [];
  for (let from = start(range.from); from < range.to; from = step(from))
    bars.push({
      from,
      label: label.format(from),
      ...sumOf(byStart.get(localDayKey(from)) ?? []),
    });
  return bars;
}

/* ---- money and export ---- */

export const formatAmount = (amount: number, currency: string): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    amount,
  );

/** The numbers over a report; what the time is worth only with a currency. */
export function statsOf(
  rows: readonly Row[],
  money: string | undefined,
): [name: string, value: string][] {
  const { seconds, billable, amount } = sumOf(rows);
  const days = new Set(rows.map(dayOf));
  return [
    ["Total", formatDuration(seconds)],
    ["Billable", `${formatDuration(billable)} · ${percent(billable, seconds)}`],
    ...(money
      ? [["Amount", formatAmount(amount, money)] as [string, string]]
      : []),
    ["Average per day worked", formatDuration(seconds / (days.size || 1))],
  ];
}

/** A value as a spreadsheet takes it; one it would read as a formula is marked as text. */
function cell(value: string | number): string {
  const text = String(value);
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

const clock = (iso: string) => new Date(iso).toTimeString().slice(0, 8);

/**
 * The rows as a file for a spreadsheet, with times as the person sees them.
 * What the time is worth is in it only when a currency is given.
 */
export function csvOf(rows: readonly Row[], currency?: string): string {
  const head = [
    "Person",
    "Client",
    "Project",
    "Description",
    "Billable",
    "Start date",
    "Start time",
    "End date",
    "End time",
    "Hours",
    "Tags",
    ...(currency ? [`Amount (${currency})`] : []),
  ];
  return [
    head,
    ...rows.map((row) => [
      row.person,
      row.client?.name ?? "",
      row.project?.name ?? "",
      row.description,
      row.billable ? "Yes" : "No",
      dayOf(row),
      clock(row.start),
      localDayKey(new Date(row.end)),
      clock(row.end),
      Number((row.seconds / 3600).toFixed(4)),
      row.tags.join(", "),
      ...(currency ? [Number(row.amount.toFixed(2))] : []),
    ]),
  ]
    .map((line) => line.map(cell).join(","))
    .join("\r\n");
}
