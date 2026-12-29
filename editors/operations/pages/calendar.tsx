import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EntryDialog } from "../components/calendar/entry-dialog.js";
import { MonthGrid } from "../components/calendar/month-grid.js";
import { TimeGrid } from "../components/calendar/time-grid.js";
import { PageHeader, WeekTotal } from "../components/ui.js";
import { timesheetApi } from "../lib/api.js";
import {
  atMinutes,
  formatPeriod,
  getWeek,
  step,
  type CalendarView,
} from "../lib/calendar/time.js";
import { useMyTime } from "../lib/my-time.js";
import { localDayKey } from "../lib/time.js";
import { toast } from "../lib/toast.js";
import type { RawEntry } from "../lib/types.js";

const VIEWS: CalendarView[] = ["day", "week", "month"];

type Editing =
  | { entry: RawEntry; span: { start: string; end: string } }
  | { entry?: undefined; span: { start: string; end: string } };

export default function CalendarPage() {
  const { entries, running, projects, weekSeconds, canLog, sheetId } =
    useMyTime();
  const [view, setView] = useState<CalendarView>(() =>
    window.innerWidth < 768 ? "day" : "week",
  );
  const [date, setDate] = useState(() => new Date());
  const [editing, setEditing] = useState<Editing>();

  // The line of the present and a running entry move with the clock.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const shown = useMemo<RawEntry[]>(
    () =>
      running
        ? [
            ...entries,
            {
              ...running,
              end: new Date(
                Math.max(now, new Date(running.start).getTime()),
              ).toISOString(),
            },
          ]
        : entries,
    [entries, running, now],
  );

  const open = (entry: RawEntry) => {
    if (entry.id === running?.id)
      return toast("This timer is running. Stop it to change the entry.");
    if (canLog) setEditing({ entry, span: entry });
  };
  const add = () => {
    const today = localDayKey(date) === localDayKey();
    const hour = today ? new Date().getHours() : 9;
    const from = Math.min(hour, 23) * 60;
    setEditing({
      span: {
        start: atMinutes(date, from).toISOString(),
        end: atMinutes(date, from + 60).toISOString(),
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Calendar"
        subtitle="Your hours by day. Click an empty spot to add an entry; drag one to move it."
        action={<WeekTotal seconds={weekSeconds} />}
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="ops-btn-ghost"
          onClick={() => setDate(new Date())}
        >
          Today
        </button>
        <button
          type="button"
          className="ops-icon-btn"
          aria-label={`Previous ${view}`}
          onClick={() => setDate((d) => step(d, view, -1))}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          className="ops-icon-btn"
          aria-label={`Next ${view}`}
          onClick={() => setDate((d) => step(d, view, 1))}
        >
          <ChevronRight size={18} />
        </button>
        <h2
          className="text-sm font-semibold text-ops-mist-100"
          aria-live="polite"
        >
          {formatPeriod(date, view)}
        </h2>
        <div className="ml-auto flex items-center gap-2">
          <div className="ops-segments" role="group" aria-label="View">
            {VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
              >
                {v[0]!.toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
          {canLog && (
            <button type="button" className="ops-btn-primary" onClick={add}>
              <Plus size={16} /> Add entry
            </button>
          )}
        </div>
      </div>

      <div className="ops-card overflow-hidden">
        {view === "month" ? (
          <MonthGrid
            date={date}
            entries={shown}
            projects={projects}
            onOpen={open}
            onDay={(day) => {
              setDate(day);
              setView("day");
            }}
          />
        ) : (
          <TimeGrid
            key={view}
            days={view === "week" ? getWeek(date) : [date]}
            entries={shown}
            runningId={running?.id ?? null}
            projects={projects}
            now={now}
            onOpen={open}
            onAdd={canLog ? (span) => setEditing({ span }) : undefined}
            onChange={
              canLog
                ? async (id, span) =>
                    timesheetApi.updateEntry(await sheetId(), id, span)
                : undefined
            }
          />
        )}
      </div>

      {editing && (
        <EntryDialog
          entry={editing.entry}
          span={editing.span}
          projects={projects}
          onClose={() => setEditing(undefined)}
          onSave={async (values) => {
            const sheet = await sheetId();
            await (editing.entry
              ? timesheetApi.updateEntry(sheet, editing.entry.id, values)
              : timesheetApi.addEntry(sheet, values));
          }}
          onDelete={
            editing.entry
              ? async () =>
                  timesheetApi.deleteEntry(await sheetId(), editing.entry.id)
              : undefined
          }
        />
      )}
    </>
  );
}
