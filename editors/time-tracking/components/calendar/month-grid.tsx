import type { TimeEntry } from "document-models/timesheet";
import { layoutDay } from "../../lib/calendar/layout.js";
import { getMonthGrid, isToday } from "../../lib/calendar/time.js";
import { NEUTRAL } from "../../lib/colors.js";
import { useProjectOf } from "../../lib/space.js";
import {
  formatDuration,
  formatTimeOfDay,
  localDayKey,
  totalSeconds,
} from "../../lib/time.js";

const SHOWN = 3;

/** A month at a glance: each day's first entries and its total. A day opens in the day view. */
export function MonthGrid({
  date,
  entries,
  onOpen,
  onDay,
}: {
  date: Date;
  entries: readonly TimeEntry[];
  onOpen: (entry: TimeEntry) => void;
  onDay: (day: Date) => void;
}) {
  const days = getMonthGrid(date);
  const projectOf = useProjectOf();
  const colorOf = (entry: TimeEntry) => projectOf(entry)?.color ?? NEUTRAL;
  return (
    <div className="h-full overflow-y-auto">
      <div className="grid grid-cols-7 border-b border-tt-line text-center text-xs font-semibold text-tt-muted">
        {days.slice(0, 7).map((day) => (
          <span key={day.getDay()} className="py-2">
            {day.toLocaleDateString([], { weekday: "short" })}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day) => {
          const own = layoutDay(entries, day).filter((b) => b.starts);
          const total = totalSeconds(own.map((b) => b.entry));
          const outside = day.getMonth() !== date.getMonth();
          return (
            <div
              key={localDayKey(day)}
              className={`flex min-h-20 min-w-0 flex-col gap-0.5 border-b border-l border-tt-line/60 p-1 md:min-h-28! ${
                outside ? "opacity-50" : ""
              }`}
            >
              <button
                type="button"
                className={`flex w-full flex-wrap items-center justify-between rounded px-1 py-0.5 text-xs hover:bg-tt-hover! ${
                  isToday(day) ? "font-bold text-tt-accent" : "text-tt-muted"
                }`}
                aria-label={`Open ${day.toLocaleDateString([], { dateStyle: "long" })}`}
                onClick={() => onDay(day)}
              >
                <span>{day.getDate()}</span>
                {total > 0 && (
                  <span className="text-[11px] text-tt-muted tabular-nums">
                    {formatDuration(total)}
                  </span>
                )}
              </button>
              {own.slice(0, SHOWN).map(({ entry }) => (
                <button
                  key={entry.id}
                  type="button"
                  title={entry.description}
                  className="hidden items-center gap-1 rounded px-1 py-0.5 text-left text-[11px] text-tt-text hover:bg-tt-hover! md:flex!"
                  onClick={() => onOpen(entry)}
                >
                  <span
                    className="size-1.5 flex-none rounded-full"
                    style={{ background: colorOf(entry) }}
                  />
                  <span className="truncate">
                    <span className="tabular-nums">
                      {formatTimeOfDay(entry.start)}
                    </span>{" "}
                    {entry.description || "No description"}
                  </span>
                </button>
              ))}
              {own.length > SHOWN && (
                <button
                  type="button"
                  className="hidden px-1 text-left text-[11px] text-tt-muted hover:text-tt-text! md:block!"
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
                      style={{ background: colorOf(entry) }}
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
