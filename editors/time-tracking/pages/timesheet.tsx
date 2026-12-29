import { X } from "lucide-react";
import type { Project } from "document-models/timetracking-workspace";
import { useState } from "react";
import { ProjectPicker } from "../components/pickers.js";
import { TimeHeader } from "../components/time-header.js";
import { Dot, DraftInput, Stepper } from "../components/ui.js";
import { formatPeriod, getWeek, isToday, step } from "../lib/calendar/time.js";
import { NEUTRAL } from "../lib/colors.js";
import { useMyTime, useProjectOf } from "../lib/space.js";
import { formatDuration, localDayKey, parseDuration } from "../lib/time.js";
import { cellChange, linesOf, type Cell } from "../lib/timesheet.js";
import { toast } from "../lib/toast.js";

/** A person's week, typed in as hours per project and day. */
export default function TimesheetPage() {
  const { entries, log } = useMyTime();
  const projectOf = useProjectOf();
  const [date, setDate] = useState(() => new Date());
  const [added, setAdded] = useState<string[]>([]);
  const week = getWeek(date);
  const lines = linesOf(entries, week, added)
    .map((line) => {
      const project = projectOf(line);
      return { ...line, project, name: project?.name ?? "No project" };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const save = (project: Project | undefined, day: Date, seconds: number) => {
    const what = {
      description: "",
      projectId: project?.id ?? null,
      billable: project?.billable ?? false,
      tags: [],
    };
    return log?.change((held) => cellChange(held, day, what, seconds));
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
            {lines.map(({ projectId, project, name, cells, seconds }) => {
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
                        onSave={(typed) => save(project, cell.day, typed)}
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
  onSave: (seconds: number) => Promise<unknown> | undefined;
}) {
  const several = entries.length > 1;
  return (
    <DraftInput
      className="tt-input w-20 px-1! text-center tabular-nums read-only:border-transparent! read-only:bg-tt-hover!"
      aria-label={name}
      title={
        several
          ? `${entries.length} entries: change them in the list`
          : undefined
      }
      readOnly={several || disabled}
      placeholder="–"
      value={seconds ? formatDuration(seconds) : ""}
      onSave={(text) => {
        const typed = text ? parseDuration(text) : 0;
        if (typed !== null && typed <= 86_400) return onSave(typed);
        toast("Write the time like 1:30, 1.5 or 90m, up to 24 hours.", {
          kind: "error",
        });
      }}
    />
  );
}
