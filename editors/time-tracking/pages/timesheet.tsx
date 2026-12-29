import { X } from "lucide-react";
import { useState } from "react";
import { ProjectPicker } from "../components/pickers.js";
import { TimeHeader } from "../components/time-header.js";
import { Dot, Stepper } from "../components/ui.js";
import { formatPeriod, getWeek, isToday, step } from "../lib/calendar/time.js";
import { NEUTRAL } from "../lib/colors.js";
import { useMyTime, useWorkspace } from "../lib/space.js";
import { formatDuration, localDayKey, parseDuration } from "../lib/time.js";
import { linesOf, setCell, type Cell } from "../lib/timesheet.js";
import { toast } from "../lib/toast.js";

/** A person's week, typed in as hours per project and day. */
export default function TimesheetPage() {
  const { entries, log } = useMyTime();
  const { projects } = useWorkspace();
  const [date, setDate] = useState(() => new Date());
  const [added, setAdded] = useState<string[]>([]);
  const week = getWeek(date);
  const lines = linesOf(entries, week, added);

  const save = (projectId: string, cell: Cell, seconds: number) => {
    const project = projects.find((p) => p.id === projectId);
    if (log)
      void setCell(
        log,
        cell,
        seconds,
        {
          description: "",
          projectId: projectId || null,
          billable: project?.billable ?? false,
          tags: [],
        },
        entries,
      );
  };

  return (
    <>
      <h1 className="sr-only">Timesheet</h1>
      <TimeHeader>
        <Stepper
          unit="week"
          onStep={(by) => setDate((day) => step(day, "week", by))}
        >
          <button
            type="button"
            className="tt-btn px-2!"
            title="Back to this week"
            aria-live="polite"
            onClick={() => setDate(new Date())}
          >
            {formatPeriod(date, "week")}
          </button>
        </Stepper>
      </TimeHeader>
      <div className="tt-card overflow-x-auto">
        <table className="tt-table">
          <thead>
            <tr>
              <th>Project</th>
              {week.map((day) => (
                <th
                  key={+day}
                  className={`px-1.5! text-center ${isToday(day) ? "text-tt-accent!" : ""}`}
                >
                  {day.toLocaleDateString([], {
                    weekday: "short",
                    day: "numeric",
                  })}
                </th>
              ))}
              <th data-number>Total</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {lines.map(({ projectId, cells, seconds }) => {
              const project = projects.find((p) => p.id === projectId);
              const name = project?.name ?? "No project";
              return (
                <tr key={projectId}>
                  <td>
                    <span className="flex min-w-36 items-center gap-2.5 font-medium">
                      <Dot color={project?.color ?? NEUTRAL} />
                      {name}
                    </span>
                  </td>
                  {cells.map((cell) => (
                    <td key={+cell.day} className="px-1.5! py-1.5!">
                      <CellField
                        name={`${name} on ${cell.day.toDateString()}`}
                        cell={cell}
                        disabled={!log}
                        onSave={(typed) => save(projectId, cell, typed)}
                      />
                    </td>
                  ))}
                  <td data-number className="font-semibold">
                    {formatDuration(seconds)}
                  </td>
                  <td className="px-1! py-1!">
                    {seconds === 0 && (
                      <button
                        type="button"
                        className="tt-icon-btn"
                        aria-label={`Take out the row ${name}`}
                        title="Take out this row"
                        onClick={() =>
                          setAdded((ids) =>
                            ids.filter((other) => other !== projectId),
                          )
                        }
                      >
                        <X size={16} />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {log && (
              <tr>
                <td colSpan={10} className="px-2! py-1.5!">
                  <ProjectPicker
                    value={undefined}
                    onPick={({ projectId }) => {
                      if (projectId)
                        setAdded((ids) => [...new Set([...ids, projectId])]);
                    }}
                  />
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td>Total</td>
              {week.map((day, index) => (
                <td
                  key={localDayKey(day)}
                  className="px-1.5! text-center tabular-nums"
                >
                  {formatDuration(
                    lines.reduce((sum, l) => sum + l.cells[index]!.seconds, 0),
                  )}
                </td>
              ))}
              <td data-number>
                {formatDuration(lines.reduce((sum, l) => sum + l.seconds, 0))}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="mt-3 text-xs text-tt-muted">
        Type hours like 1:30, 1.5 or 90m. A day with several entries for a
        project is changed in the list.
      </p>
    </>
  );
}

function CellField({
  name,
  cell: { entries, seconds },
  disabled,
  onSave,
}: {
  name: string;
  cell: Cell;
  disabled: boolean;
  onSave: (seconds: number) => void;
}) {
  const several = entries.length > 1;
  const shown = seconds ? formatDuration(seconds) : "";
  return (
    <input
      // Written anew when the entries change it.
      key={shown}
      className="tt-input w-20 px-1! text-center tabular-nums read-only:border-transparent! read-only:bg-tt-hover!"
      aria-label={name}
      title={
        several
          ? `${entries.length} entries: change them in the list`
          : undefined
      }
      readOnly={several || disabled}
      placeholder="–"
      defaultValue={shown}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.currentTarget.value = shown;
        if (event.key === "Enter" || event.key === "Escape")
          event.currentTarget.blur();
      }}
      onBlur={(event) => {
        const text = event.target.value.trim();
        if (text === shown) return;
        const typed = text ? parseDuration(text) : 0;
        if (typed !== null && typed <= 86_400) return onSave(typed);
        event.target.value = shown;
        toast("Write the time like 1:30, 1.5 or 90m, up to 24 hours.", {
          kind: "error",
        });
      }}
    />
  );
}
