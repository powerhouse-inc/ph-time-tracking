/** What each report says on paper. */
import {
  barsOf,
  formatAmount,
  groupsOf,
  GROUPINGS,
  rangeDates,
  rangeKey,
  statsOf,
  sumOf,
  WITHIN,
  type Group,
  type Grouping,
  type Range,
  type Row,
  type Sum,
} from "../report.js";
import type { PersonTime } from "../team.js";
import { formatDuration, formatTimeOfDay, percent } from "../time.js";
import type { PrintedReport, PrintedRow } from "./save-report.js";

/** Whose time it is and when, under the title. */
function about(space: string, rows: readonly Row[], range: Range): string[] {
  const people = [...new Set(rows.map((row) => row.person))];
  return [
    `${space} · ${rangeDates(range)}`,
    people.length > 4 ? `${people.length} people` : people.join(", "),
  ];
}

export function printedSummary(
  space: string,
  rows: readonly Row[],
  range: Range,
  by: Grouping,
  money: string | undefined,
): PrintedReport {
  const whole = sumOf(rows);
  const numbers = ({ seconds, amount }: Sum) => [
    formatDuration(seconds),
    percent(seconds, whole.seconds),
    ...(money ? [formatAmount(amount, money)] : []),
  ];
  const line = (group: Group, more: Partial<PrintedRow>): PrintedRow => ({
    cells: [group.name, ...numbers(group)],
    ...more,
  });
  return {
    file: `time-report-${rangeKey(range)}`,
    title: "Time report",
    about: about(space, rows, range),
    stats: statsOf(rows, money),
    bars: barsOf(rows, range),
    head: [
      GROUPINGS.find(([key]) => key === by)![1],
      "Time",
      "Share",
      ...(money ? ["Amount"] : []),
    ],
    words: 1,
    rows: groupsOf(rows, by).flatMap((group) => [
      line(group, { color: group.color }),
      ...groupsOf(group.rows, WITHIN[by]).map((part) =>
        line(part, { inner: true }),
      ),
    ]),
    total: ["Total", ...numbers(whole)],
  };
}

export function printedEntries(
  space: string,
  rows: readonly Row[],
  range: Range,
  money: string | undefined,
): PrintedReport {
  const { seconds, amount } = sumOf(rows);
  return {
    file: `time-entries-${rangeKey(range)}`,
    title: "Time entries",
    about: about(space, rows, range),
    stats: statsOf(rows, money),
    head: [
      "Entry",
      "Project",
      "Person",
      "When",
      "Time",
      ...(money ? ["Amount"] : []),
    ],
    words: 4,
    rows: rows.map((row) => ({
      cells: [
        row.description || "No description",
        [row.project?.name, row.client?.name].filter(Boolean).join(" · "),
        row.person,
        `${new Date(row.start).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}, ${formatTimeOfDay(row.start)} – ${formatTimeOfDay(row.end)}`,
        formatDuration(row.seconds),
        ...(money
          ? [row.billable ? formatAmount(row.amount, money) : "–"]
          : []),
      ],
      color: row.project?.color,
    })),
    total: [
      "Total",
      "",
      "",
      "",
      formatDuration(seconds),
      ...(money ? [formatAmount(amount, money)] : []),
    ],
  };
}

/** Everybody with their projects, and how much of their planned time they worked. */
export function printedTeam(
  space: string,
  people: readonly PersonTime[],
  range: Range,
  money: string,
): PrintedReport {
  const rows = people.flatMap((person) => person.rows);
  const whole = sumOf(rows);
  const numbers = ({ seconds, billable, amount }: Sum, planned?: number) => [
    formatDuration(seconds),
    planned ? percent(seconds, planned) : "–",
    percent(billable, seconds),
    formatAmount(amount, money),
  ];
  return {
    file: `team-report-${rangeKey(range)}`,
    title: "Team report",
    about: [`${space} · ${rangeDates(range)}`],
    stats: statsOf(rows, money),
    bars: barsOf(rows, range),
    head: ["Person", "Time", "Of planned", "Billable", "Amount"],
    words: 1,
    rows: people.flatMap((person) => [
      { cells: [person.name, ...numbers(person, person.planned)] },
      ...groupsOf(person.rows, "project").map((project) => ({
        cells: [project.name, ...numbers(project)],
        color: project.color,
        inner: true,
      })),
    ]),
    total: ["Total", ...numbers(whole)],
  };
}
