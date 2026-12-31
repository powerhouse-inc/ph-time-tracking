export interface Span {
  start: string;
  end: string;
}

export const secondsOf = ({ start, end }: Span): number =>
  Math.max(0, Math.round((Date.parse(end) - Date.parse(start)) / 1000));

export const totalSeconds = (spans: readonly Span[]): number =>
  spans.reduce((sum, span) => sum + secondsOf(span), 0);

const two = (n: number) => String(n).padStart(2, "0");

/** "1:30:05": every duration in the app is written this way. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
}

export const percent = (part: number, whole: number): string =>
  `${whole ? Math.round((part / whole) * 100) : 0}%`;

/**
 * The seconds in a typed duration, or null when it isn't one. It takes
 * "1:30", "1:30:15", "1.5" and "1,5" (hours), "90m", "1h 30m" and "45s".
 */
export function parseDuration(text: string): number | null {
  const typed = text.trim().toLowerCase().replace(",", ".");
  if (!typed) return null;
  const clock = /^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/.exec(typed);
  if (clock)
    return (
      Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3] ?? 0)
    );
  if (/^\d*\.?\d+$/.test(typed)) return Math.round(Number(typed) * 3600);
  const units =
    /^(?:(\d*\.?\d+)\s*h)?\s*(?:(\d*\.?\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s)?$/.exec(
      typed,
    );
  if (!units) return null;
  const [hours, minutes, seconds] = units.slice(1).map((n) => Number(n ?? 0));
  return Math.round(hours! * 3600 + minutes! * 60 + seconds!);
}

/**
 * Writes moments on the person's own clock. Making a formatter takes a
 * hundred times as long as using it, so each is made once. It writes UTC and
 * gets the moment moved, so that it follows when the computer changes its zone.
 */
function onOwnClock(options: Intl.DateTimeFormatOptions) {
  let format: Intl.DateTimeFormat | undefined;
  return (moment: Date): string => {
    if (Number.isNaN(moment.getTime())) return "Invalid Date";
    format ??= new Intl.DateTimeFormat([], { ...options, timeZone: "UTC" });
    return format.format(
      moment.getTime() - moment.getTimezoneOffset() * 60_000,
    );
  };
}

const timeOfDay = onOwnClock({ hour: "2-digit", minute: "2-digit" });
const shortDay = { weekday: "short", month: "short", day: "numeric" } as const;
const dayThisYear = onOwnClock(shortDay);
const dayOfAnyYear = onOwnClock({ ...shortDay, year: "numeric" });

export const formatTimeOfDay = (iso: string): string =>
  timeOfDay(new Date(iso));

/** "2026-12-29" in the person's own time zone. */
export const localDayKey = (day: Date = new Date()): string =>
  `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;

/** The day something started on, in the person's own time zone. */
export const dayOf = ({ start }: Pick<Span, "start">): string =>
  localDayKey(new Date(start));

export const dayFromKey = (key: string): Date => new Date(`${key}T00:00:00`);

/** "Today", "Yesterday", or "Mon, Dec 28"; with its year when that is another one. */
export function dayName(key: string, today: Date = new Date()): string {
  if (key === localDayKey(today)) return "Today";
  if (key === localDayKey(addDays(today, -1))) return "Yesterday";
  const day = dayFromKey(key);
  return day.getFullYear() === today.getFullYear()
    ? dayThisYear(day)
    : dayOfAnyYear(day);
}

/** The midnight that starts the Monday of a day's week. */
export function startOfWeek(day: Date = new Date()): Date {
  const monday = new Date(day);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

export function addDays(day: Date, by: number): Date {
  const moved = new Date(day);
  moved.setDate(moved.getDate() + by);
  return moved;
}

/** Whether this computer knows a time zone by that name. */
export function isZone(name: string | null | undefined): name is string {
  if (!name) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}
