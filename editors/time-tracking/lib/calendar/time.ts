/** The calendar's arithmetic, in the person's own time zone. */
import { addDays, localDayKey, startOfWeek } from "../time.js";

/** Pixels per hour in the day and week views. */
export const HOUR_HEIGHT = 56;
/** Entries are drawn and dropped on quarters of an hour. */
export const SNAP_MINUTES = 15;
export const DAY_MINUTES = 24 * 60;
/** Where the view opens when nothing asks for an earlier hour. */
export const DEFAULT_WORK_START = 8;

export type CalendarView = "day" | "week" | "month";

export const minutesToY = (minutes: number) => (minutes / 60) * HOUR_HEIGHT;

/** The quarter of an hour at a height in the grid. */
export function yToMinutes(y: number): number {
  const minutes =
    Math.round(((y / HOUR_HEIGHT) * 60) / SNAP_MINUTES) * SNAP_MINUTES;
  return Math.min(DAY_MINUTES, Math.max(0, minutes));
}

/** A moment on a day, by its minutes since midnight as the clock shows them. */
export function atMinutes(day: Date, minutes: number): Date {
  const at = new Date(day);
  at.setHours(0, minutes, 0, 0);
  return at;
}

export function getWeek(date: Date): Date[] {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Six weeks from the Monday on or before the 1st of the month. */
export function getMonthGrid(date: Date): Date[] {
  const first = startOfWeek(new Date(date.getFullYear(), date.getMonth(), 1));
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
}

export function step(date: Date, view: CalendarView, by: number): Date {
  if (view === "month")
    return new Date(date.getFullYear(), date.getMonth() + by, 1);
  return addDays(date, view === "week" ? by * 7 : by);
}

/** The number of a week in its year, as calendars print it. */
export function weekNumber(date: Date): number {
  const thursday = addDays(startOfWeek(date), 3);
  const first = startOfWeek(new Date(thursday.getFullYear(), 0, 4));
  return 1 + Math.round((+startOfWeek(date) - +first) / (7 * 864e5));
}

export function formatPeriod(date: Date, view: CalendarView): string {
  if (view === "day")
    return date.toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  if (view === "month")
    return date.toLocaleDateString([], { month: "long", year: "numeric" });
  const monday = startOfWeek(date);
  return `${new Intl.DateTimeFormat([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).formatRange(monday, addDays(monday, 6))} · W${weekNumber(date)}`;
}

export const isToday = (day: Date) => localDayKey(day) === localDayKey();

/** "09:30", as a time field takes it. */
export function clockOf(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

/** The moment a date field and a time field name together; null while one is empty. */
export function fromFields(day: string, clock: string): Date | null {
  const at = new Date(`${day}T${clock}`);
  return Number.isNaN(at.getTime()) ? null : at;
}
