import { layoutDay } from "../../lib/calendar/layout.js";
import { getMonthGrid, isToday } from "../../lib/calendar/time.js";
import {
  durationSeconds,
  formatDurationShort,
  formatTimeOfDay,
  localDayKey,
} from "../../lib/time.js";
import type { RawEntry, WorkspaceProject } from "../../lib/types.js";

const SHOWN = 3;

/** A month at a glance: each day's first entries and its total. A day opens in the day view. */
export function MonthGrid({
  date,
  entries,
  projects,
  onOpen,
  onDay,
}: {
  date: Date;
  entries: RawEntry[];
  projects: WorkspaceProject[];
  onOpen: (entry: RawEntry) => void;
  onDay: (day: Date) => void;
}) {
  const days = getMonthGrid(date);
  const colorOf = (id: string | null) =>
    projects.find((p) => p.localId === id)?.color ?? "#8a8a99";
  return (
    <div>
      <div className="grid grid-cols-7 border-b border-ops-ink-600 text-center text-xs font-semibold text-ops-mist-300">
        {days.slice(0, 7).map((day) => (
          <span key={day.getDay()} className="py-2">
            {day.toLocaleDateString([], { weekday: "short" })}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const own = layoutDay(entries, day).filter((b) => b.starts);
          const total = own.reduce(
            (sum, b) => sum + durationSeconds(b.entry.start, b.entry.end),
            0,
          );
          const outside = day.getMonth() !== date.getMonth();
          return (
            <div
              key={localDayKey(day)}
              className={`flex min-h-20 min-w-0 flex-col gap-0.5 border-b border-l border-ops-ink-600/60 p-1 md:min-h-28! ${
                outside ? "opacity-50" : ""
              }`}
            >
              <button
                type="button"
                className={`flex w-full flex-wrap items-center justify-between rounded px-1 py-0.5 text-xs hover:bg-ops-ink-700! ${
                  isToday(day)
                    ? "font-bold text-ops-magenta"
                    : "text-ops-mist-300"
                }`}
                aria-label={`Open ${day.toLocaleDateString([], { dateStyle: "long" })}`}
                onClick={() => onDay(day)}
              >
                <span>{day.getDate()}</span>
                {total > 0 && (
                  <span className="text-[11px] text-ops-mist-300 tabular-nums">
                    {formatDurationShort(total)}
                  </span>
                )}
              </button>
              {own.slice(0, SHOWN).map(({ entry }) => (
                <button
                  key={entry.id}
                  type="button"
                  title={entry.description}
                  className="hidden truncate rounded border-l-2 px-1 py-0.5 text-left text-[11px] text-ops-mist-200 hover:bg-ops-ink-700! md:block!"
                  style={{ borderColor: colorOf(entry.projectId) }}
                  onClick={() => onOpen(entry)}
                >
                  <span className="tabular-nums">
                    {formatTimeOfDay(entry.start)}
                  </span>{" "}
                  {entry.description}
                </button>
              ))}
              {own.length > SHOWN && (
                <button
                  type="button"
                  className="hidden px-1 text-left text-[11px] text-ops-mist-400 hover:text-ops-mist-100! md:block!"
                  onClick={() => onDay(day)}
                >
                  {own.length - SHOWN} more
                </button>
              )}
              {own.length > 0 && (
                <span className="flex flex-wrap gap-1 px-1 md:hidden!">
                  {own.slice(0, 5).map(({ entry }) => (
                    <span
                      key={entry.id}
                      className="size-1.5 rounded-full"
                      style={{ background: colorOf(entry.projectId) }}
                    />
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
