/** Everybody's time side by side, for the people who run the team. */
import type { Member } from "document-models/timetracking-workspace";
import type { RunningEntry } from "document-models/timesheet";
import { shortAddress } from "./address.js";
import type { Sheet, Workspace } from "./read.js";
import { sumOf, type Range, type Row, type Sum } from "./report.js";
import { addDays, dayOf, localDayKey, totalSeconds } from "./time.js";

export interface PersonTime extends Sum {
  /** In lower case; "" for a member without an address. */
  address: string;
  name: string;
  member: Member | undefined;
  sheetId: string | undefined;
  running: RunningEntry | undefined;
  /** Their rows in the period. */
  rows: Row[];
  /** Logged since midnight; a running timer is not in it. */
  today: number;
  /** When they last stopped working; time entered ahead doesn't count. */
  lastEnd: string | undefined;
  /** The seconds they are meant to work in the period, if that is set. */
  planned: number | undefined;
}

/** The share of a week's work that falls into a period, from Monday to Friday. */
function weeksOfWork({ from, to }: Range): number {
  let days = 0;
  for (let day = from; day < to; day = addDays(day, 1))
    if (day.getDay() % 6 !== 0) days++;
  return days / 5;
}

/**
 * The team's members, also those without any time, then everybody else with
 * time in the period or a running timer: hours of someone who left still count.
 */
export function teamTime(
  { members, otherNames }: Pick<Workspace, "members" | "otherNames">,
  sheets: readonly Sheet[],
  /** All rows there are, newest first. */
  rows: readonly Row[],
  period: Range,
  now: Date,
): PersonTime[] {
  const weeks = weeksOfWork(period);
  const byOwner = Map.groupBy(rows, (row) => row.owner);
  const sheetOf = new Map(
    sheets.map((s) => [s.ownerAddress?.toLowerCase() ?? "", s]),
  );
  const today = localDayKey(now);
  const personOf = (address: string, member?: Member): PersonTime => {
    const all = byOwner.get(address) ?? [];
    const own = all.filter((row) => {
      const start = new Date(row.start);
      return start >= period.from && start < period.to;
    });
    const sheet = address ? sheetOf.get(address) : undefined;
    return {
      ...sumOf(own),
      address,
      name: member?.name ?? otherNames?.get(address) ?? shortAddress(address),
      member,
      sheetId: sheet?.id,
      running: sheet?.running ?? undefined,
      rows: own,
      today: totalSeconds(all.filter((row) => dayOf(row) === today)),
      lastEnd: all.find((row) => new Date(row.start) <= now)?.end,
      planned: member?.weeklyHours
        ? member.weeklyHours * weeks * 3600
        : undefined,
    };
  };
  const active = members
    .filter((m) => m.status !== "ARCHIVED")
    .map((m) => personOf(m.address?.toLowerCase() ?? "", m));
  const listed = new Set(active.map((person) => person.address));
  const others = [...sheetOf.keys()]
    .filter((address) => address && !listed.has(address))
    .map((address) =>
      personOf(
        address,
        members.find((m) => m.address?.toLowerCase() === address),
      ),
    )
    .filter((person) => person.seconds > 0 || person.running);
  return [...active, ...others];
}
