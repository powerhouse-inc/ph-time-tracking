import type { TimeEntry } from "document-models/timesheet";
import { useState, type SubmitEvent } from "react";
import type { Details, TimeLog } from "../lib/api.js";
import { clockOf, fromFields } from "../lib/calendar/time.js";
import { removeEntries } from "../lib/entries.js";
import {
  addDays,
  formatDuration,
  localDayKey,
  parseDuration,
  secondsOf,
  type Span,
} from "../lib/time.js";
import { useBusy } from "../lib/use-busy.js";
import { Modal } from "./modal.js";
import { BillableToggle, ProjectPicker, TagPicker } from "./pickers.js";

const lastHour = (): Span => {
  const end = new Date();
  end.setSeconds(0, 0);
  return {
    start: new Date(+end - 3_600_000).toISOString(),
    end: end.toISOString(),
  };
};

/** Adds time by hand, or changes an entry that exists. */
export function EntryDialog({
  log,
  entry,
  details,
  span,
  onSaved,
  onClose,
}: {
  log: TimeLog;
  /** The entry to change; without one the dialog adds a new entry. */
  entry?: TimeEntry;
  /** What a new entry starts with. */
  details?: Details;
  span?: Span;
  onSaved?: () => void;
  onClose: () => void;
}) {
  const [first] = useState(() => entry ?? span ?? lastHour());
  const [from, to] = [new Date(first.start), new Date(first.end)];
  const [what, setWhat] = useState<Details>(
    entry ??
      details ?? {
        description: "",
        projectId: null,
        billable: false,
        tags: [],
      },
  );
  const [day, setDay] = useState(localDayKey(from));
  const [startClock, setStartClock] = useState(clockOf(from));
  const [endClock, setEndClock] = useState(clockOf(to));
  const [busy, run] = useBusy();
  const change = (patch: Partial<Details>) =>
    setWhat((w) => ({ ...w, ...patch }));

  // An untouched time keeps its seconds, which the fields don't show.
  const start =
    day === localDayKey(from) && startClock === clockOf(from)
      ? from
      : fromFields(day, startClock);
  let end = fromFields(day, endClock);
  // An end before its start is on the next day: work over midnight.
  if (start && end && end <= start && endClock !== startClock)
    end = addDays(end, 1);
  if (start === from && endClock === clockOf(to)) end = to;
  const times =
    start && end
      ? { start: start.toISOString(), end: end.toISOString() }
      : undefined;
  const seconds = times ? secondsOf(times) : 0;

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || !times || seconds === 0) return;
    const { description, projectId, billable, tags } = what;
    const values = {
      description: description.trim(),
      projectId: projectId ?? null,
      billable,
      tags,
    };
    run(async () => {
      await (entry
        ? log.update([entry.id], { ...values, ...times })
        : log.add(values, times));
      onSaved?.();
      onClose();
    });
  };

  return (
    <Modal title={entry ? "Edit time entry" : "Add time"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <input
          autoFocus
          className="tt-input"
          aria-label="What did you work on?"
          placeholder="What did you work on?"
          value={what.description}
          onChange={(e) => change({ description: e.target.value })}
        />
        <div className="flex items-center gap-1">
          <ProjectPicker
            value={what.projectId}
            className="max-w-60 border! border-tt-edge!"
            onPick={(projectId, billable = what.billable) =>
              change(entry ? { projectId } : { projectId, billable })
            }
          />
          <TagPicker value={what.tags} onPick={(tags) => change({ tags })} />
          <BillableToggle
            value={what.billable}
            onPick={(billable) => change({ billable })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="tt-field">
            Day
            <input
              type="date"
              required
              className="tt-input"
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </label>
          <label className="tt-field">
            Duration
            <input
              // Written anew when the times change it.
              key={seconds}
              className="tt-input tabular-nums"
              defaultValue={formatDuration(seconds)}
              title="For example 1:30, 1.5 or 90m"
              onBlur={(e) => {
                const typed = parseDuration(e.target.value);
                if (start && typed && typed !== seconds && typed < 86_400)
                  setEndClock(clockOf(new Date(+start + typed * 1000)));
                else e.target.value = formatDuration(seconds);
              }}
            />
          </label>
          <label className="tt-field">
            Start
            <input
              type="time"
              required
              className="tt-input"
              value={startClock}
              onChange={(e) => setStartClock(e.target.value)}
            />
          </label>
          <label className="tt-field">
            End
            <input
              type="time"
              required
              className="tt-input"
              value={endClock}
              onChange={(e) => setEndClock(e.target.value)}
            />
          </label>
        </div>
        {seconds === 0 && (
          <p className="text-xs text-tt-bad">
            The end must be after the start.
          </p>
        )}
        <div className="flex items-center gap-2">
          {entry && (
            <button
              type="button"
              className="tt-btn text-tt-bad"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await removeEntries(log, [entry]);
                  onClose();
                })
              }
            >
              Delete
            </button>
          )}
          <button
            type="button"
            className="tt-btn-ghost ml-auto"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="tt-btn-primary"
            disabled={busy || seconds === 0}
          >
            {entry ? "Save" : "Add time"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
