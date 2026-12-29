import type { TimeEntry } from "document-models/timesheet";
import { useMemo, useState } from "react";
import { MonthGrid } from "../components/calendar/month-grid.js";
import { TimeGrid } from "../components/calendar/time-grid.js";
import { EntryDialog } from "../components/entry-dialog.js";
import { ProjectBar } from "../components/project-bar.js";
import { TimeHeader } from "../components/time-header.js";
import { Segments, Stepper } from "../components/ui.js";
import {
  atMinutes,
  formatPeriod,
  getWeek,
  step,
  type CalendarView,
} from "../lib/calendar/time.js";
import { useMyTime } from "../lib/space.js";
import { addDays, type Span } from "../lib/time.js";
import { toast } from "../lib/toast.js";
import { useNow } from "../lib/use-now.js";

const VIEWS = [
  ["day", "Day"],
  ["week", "Week"],
  ["month", "Month"],
] as const;

export default function CalendarPage() {
  const { entries, running, log } = useMyTime();
  const [view, setView] = useState<CalendarView>(() =>
    window.innerWidth < 768 ? "day" : "week",
  );
  const [date, setDate] = useState(() => new Date());
  const [editing, setEditing] = useState<{ entry?: TimeEntry; span?: Span }>();

  const days = useMemo(
    () => (view === "week" ? getWeek(date) : [date]),
    [view, date],
  );
  // The line of the present and a running entry move with the clock.
  const now = useNow(30_000);
  const shown = useMemo<readonly TimeEntry[]>(() => {
    if (!running) return entries;
    const end = new Date(Math.max(now, Date.parse(running.start)));
    return [...entries, { ...running, end: end.toISOString() }];
  }, [entries, running, now]);

  // Dragging lays the days out anew at every step: years of entries would slow it.
  const inSight = useMemo(() => {
    const from = atMinutes(days[0]!, 0);
    const to = addDays(atMinutes(days.at(-1)!, 0), 1);
    return shown.filter(
      ({ start, end }) => new Date(start) < to && new Date(end) > from,
    );
  }, [shown, days]);

  const open = (entry: TimeEntry) => {
    if (entry.id === running?.id)
      toast("This timer is running. Stop it to change its times.");
    else if (log) setEditing({ entry });
  };

  return (
    <>
      <h1 className="sr-only">Calendar</h1>
      <TimeHeader>
        <Stepper
          unit={view}
          onStep={(by) => setDate((day) => step(day, view, by))}
        >
          <button
            type="button"
            className="tt-btn px-2!"
            title="Back to today"
            aria-live="polite"
            onClick={() => setDate(new Date())}
          >
            {formatPeriod(date, view)}
          </button>
        </Stepper>
        <Segments
          label="Period"
          options={VIEWS}
          value={view}
          onPick={setView}
        />
      </TimeHeader>
      <div className="tt-card flex min-h-0 flex-1 flex-col overflow-hidden">
        {view !== "month" && <ProjectBar days={days} entries={inSight} />}
        <div className="min-h-0 flex-1">
          {view === "month" ? (
            <MonthGrid
              date={date}
              entries={shown}
              onOpen={open}
              onDay={(day) => {
                setDate(day);
                setView("day");
              }}
            />
          ) : (
            <TimeGrid
              key={view}
              days={days}
              entries={inSight}
              runningId={running?.id}
              now={now}
              onOpen={open}
              onAdd={log && ((span) => setEditing({ span }))}
              onChange={log && ((id, span) => log.update([id], span))}
            />
          )}
        </div>
      </div>
      {editing && log && (
        <EntryDialog
          log={log}
          entry={editing.entry}
          span={editing.span}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
