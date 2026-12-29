import { Play } from "lucide-react";
import { useState } from "react";
import {
  durationSeconds,
  formatDurationShort,
  formatTimeOfDay,
  localDayKey,
} from "../lib/time.js";
import type { RawEntry, WorkspaceProject } from "../lib/types.js";

/** This many days show at first; the rest on request, so years of entries stay quick. */
const DAYS_SHOWN = 14;

/** Logged entries by day, newest first. */
export function EntryList({
  entries,
  projects,
  onOpen,
  onAgain,
}: {
  entries: RawEntry[];
  projects: WorkspaceProject[];
  /** Opens an entry to change it; undefined for someone who may only look. */
  onOpen?: (entry: RawEntry) => void;
  /** Starts the timer again for the same work; undefined while it runs. */
  onAgain?: (entry: RawEntry) => void;
}) {
  const [shown, setShown] = useState(DAYS_SHOWN);
  const projectById = new Map(projects.map((p) => [p.localId, p]));
  const byDay = Map.groupBy(
    [...entries].sort((a, b) => b.start.localeCompare(a.start)),
    (entry) => localDayKey(new Date(entry.start)),
  );

  if (entries.length === 0)
    return (
      <p className="ops-card mt-4 px-6 py-12 text-center text-sm text-ops-mist-300">
        Nothing logged yet. Start the timer, or add past hours in the calendar.
      </p>
    );

  return (
    <div className="mt-4 flex flex-col gap-4">
      {[...byDay].slice(0, shown).map(([day, dayEntries]) => (
        <section key={day} className="ops-card overflow-hidden">
          <header className="flex items-center justify-between border-b border-ops-ink-600 px-4 py-2.5 text-sm">
            <h2 className="font-semibold text-ops-mist-100">
              {new Date(`${day}T00:00:00`).toLocaleDateString([], {
                weekday: "long",
                month: "short",
                day: "numeric",
              })}
            </h2>
            <span className="text-ops-mist-300 tabular-nums">
              {formatDurationShort(
                dayEntries.reduce(
                  (sum, e) => sum + durationSeconds(e.start, e.end),
                  0,
                ),
              )}
            </span>
          </header>
          {dayEntries.map((entry) => {
            const project = projectById.get(entry.projectId ?? "");
            return (
              <div
                key={entry.id}
                className="flex items-center gap-2 border-b border-ops-ink-600/50 pr-2 last:border-0! hover:bg-ops-ink-700/50!"
              >
                <button
                  type="button"
                  disabled={!onOpen}
                  className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-left"
                  onClick={() => onOpen?.(entry)}
                >
                  <span
                    className="size-2.5 flex-none rounded-full"
                    style={{ background: project?.color ?? "#8a8a99" }}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-ops-mist-100">
                      {entry.description}
                    </span>
                    <span className="block truncate text-xs text-ops-mist-300">
                      {project?.name ?? "No project"}
                      {!entry.billable && " · Not billable"}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-medium text-ops-mist-100 tabular-nums">
                      {formatDurationShort(
                        durationSeconds(entry.start, entry.end),
                      )}
                    </span>
                    <span className="block text-xs text-ops-mist-300 tabular-nums">
                      {formatTimeOfDay(entry.start)}–
                      {formatTimeOfDay(entry.end)}
                    </span>
                  </span>
                </button>
                {onAgain && (
                  <button
                    type="button"
                    className="ops-icon-btn"
                    aria-label={`Start the timer again for ${entry.description}`}
                    title="Start again"
                    onClick={() => onAgain(entry)}
                  >
                    <Play size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </section>
      ))}
      {byDay.size > shown && (
        <button
          type="button"
          className="ops-btn-ghost self-center"
          onClick={() => setShown((n) => n + 30)}
        >
          Show earlier days
        </button>
      )}
    </div>
  );
}
