/** Days and clock times as a person in a time zone means them. */

export const CLOCK = /^([01]?\d|2[0-3]):([0-5]\d)$/;

const DAY_MS = 864e5;

/** Whether it is a day such as 2026-12-29; 2026-02-30 isn't one. */
export const isDay = (text: string): boolean => {
  const at = /^\d{4}-\d{2}-\d{2}$/.test(text) ? Date.parse(text) : NaN;
  return !Number.isNaN(at) && new Date(at).toISOString().startsWith(text);
};

/** The clock on the wall there, as if it were UTC. */
function wallAt(moment: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(moment);
  const of = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(
    of("year"),
    of("month") - 1,
    of("day"),
    of("hour"),
    of("minute"),
    of("second"),
  );
}

/** The day, as "2026-12-29". */
export const dayAt = (moment: number, zone: string): string =>
  new Date(wallAt(moment, zone)).toISOString().slice(0, 10);

/** The time of day, as "09:05". */
export const clockAt = (moment: number, zone: string): string =>
  new Date(wallAt(moment, zone)).toISOString().slice(11, 16);

export function momentOf(day: string, clock: string, zone: string): number {
  const wall = Date.parse(`${day}T${clock.padStart(5, "0")}:00Z`);
  // The offset is looked up twice: the clocks may change in between.
  const near = wall - (wallAt(wall, zone) - wall);
  const moment = wall - (wallAt(near, zone) - near);
  // A time that the clocks skip, such as midnight in Santiago in September: the
  // later of the two, or a day would begin on the evening before.
  return wallAt(moment, zone) === wall ? moment : Math.max(near, moment);
}

export const dayAfter = (day: string, by: number): string =>
  new Date(Date.parse(day) + by * DAY_MS).toISOString().slice(0, 10);

/** The Monday of a day's week. */
export const mondayOf = (day: string): string =>
  dayAfter(day, -((new Date(day).getUTCDay() + 6) % 7));

/** "Tue 2026-12-29": a bot can't work out weekdays by itself. */
export const withWeekday = (day: string): string =>
  `${new Date(day).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })} ${day}`;
