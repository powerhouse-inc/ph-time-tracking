/** Days and clock times as a person in a time zone means them. */

export const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const CLOCK = /^([01]?\d|2[0-3]):([0-5]\d)$/;

const DAY_MS = 864e5;

export function isZone(name: string | null | undefined): name is string {
  if (!name) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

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
  return wall - (wallAt(near, zone) - near);
}

export const dayAfter = (day: string, by: number): string =>
  new Date(Date.parse(day) + by * DAY_MS).toISOString().slice(0, 10);

/** The Monday of a day's week. */
export const mondayOf = (day: string): string =>
  dayAfter(day, -((new Date(day).getUTCDay() + 6) % 7));

/** "Tue 2026-12-29": a bot can't work out weekdays by itself. */
export const withWeekday = (day: string): string =>
  `${new Date(day).toLocaleDateString("en", { weekday: "short", timeZone: "UTC" })} ${day}`;
