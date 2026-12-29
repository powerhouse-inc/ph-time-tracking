/** A week as a grid: a row for each project, a column for each day. */
import type { TimeEntry } from "document-models/timesheet";
import type { Details, TimeLog } from "./api.js";
import { atMinutes } from "./calendar/time.js";
import { addDays, localDayKey, secondsOf, totalSeconds } from "./time.js";

export interface Cell {
  day: Date;
  entries: TimeEntry[];
  seconds: number;
}

export interface Line {
  /** "" for time without a project. */
  projectId: string;
  cells: Cell[];
  seconds: number;
}

/** The week's lines: every project with time in it, then those the person added. */
export function linesOf(
  entries: readonly TimeEntry[],
  week: readonly Date[],
  added: readonly string[],
): Line[] {
  const days = new Set(week.map((day) => localDayKey(day)));
  const inWeek = entries.filter((e) =>
    days.has(localDayKey(new Date(e.start))),
  );
  const byProject = Map.groupBy(inWeek, (entry) => entry.projectId ?? "");
  return [...new Set([...byProject.keys(), ...added])].map((projectId) => {
    const own = byProject.get(projectId) ?? [];
    return {
      projectId,
      seconds: totalSeconds(own),
      cells: week.map((day) => {
        const today = own.filter(
          (e) => localDayKey(new Date(e.start)) === localDayKey(day),
        );
        return { day, entries: today, seconds: totalSeconds(today) };
      }),
    };
  });
}

const MORNING = 9 * 60;

/**
 * Makes a cell last as long as was typed. A new entry follows the day's last
 * one, or starts at nine. A cell of several entries has no one length to set.
 */
export function setCell(
  log: TimeLog,
  { day, entries: [only, ...others] }: Cell,
  seconds: number,
  what: Details,
  all: readonly TimeEntry[],
): Promise<unknown> | undefined {
  if (others.length > 0) return;
  if (only) {
    if (seconds === secondsOf(only)) return;
    if (seconds === 0) return log.remove([only]);
    const end = new Date(Date.parse(only.start) + seconds * 1000).toISOString();
    return log.update([only.id], { end });
  }
  if (seconds === 0) return;
  const tomorrow = +addDays(atMinutes(day, 0), 1);
  const last = Math.max(
    +atMinutes(day, MORNING),
    ...all
      .filter((e) => localDayKey(new Date(e.start)) === localDayKey(day))
      .map((e) => Date.parse(e.end)),
  );
  // Work that would run past midnight starts early enough to fit the day.
  const start = Math.max(
    +atMinutes(day, 0),
    Math.min(last, tomorrow - seconds * 1000),
  );
  return log.add(what, {
    start: new Date(start).toISOString(),
    end: new Date(start + seconds * 1000).toISOString(),
  });
}
