import type { TimeEntry } from "document-models/timesheet";
import { useRef, useState, type SubmitEvent } from "react";
import type { Details, TimeLog } from "../lib/api.js";
import { clockOf, fromFields } from "../lib/calendar/time.js";
import { changed, isEmpty } from "../lib/changed.js";
import { removeEntries } from "../lib/entries.js";
import {
  addDays,
  dayFromKey,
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
  /** The entry to change, as it is when the dialog opens; without one a new entry is added. */
  entry?: TimeEntry;
  /** What a new entry starts with. */
  details?: Details;
  span?: Span;
  onSaved?: () => void;
  onClose: () => void;
}) {
  /** The times to the second, which the fields don't show; they count as long as those agree. */
  const [exact, setExact] = useState(() => {
    const { start, end } = entry ?? span ?? lastHour();
    return { start: new Date(start), end: new Date(end) };
  });
  const [what, setWhat] = useState<Details>(
    entry ??
      details ?? {
        description: "",
        projectId: null,
        billable: false,
        tags: [],
      },
  );
  const [day, setDay] = useState(localDayKey(exact.start));
  const [startClock, setStartClock] = useState(clockOf(exact.start));
  const [endClock, setEndClock] = useState(clockOf(exact.end));
  const lengthField = useRef<HTMLInputElement>(null);
  const [busy, run] = useBusy();
  const change = (patch: Partial<Details>) =>
    setWhat((w) => ({ ...w, ...patch }));

  const start =
    day === localDayKey(exact.start) && startClock === clockOf(exact.start)
      ? exact.start
      : fromFields(day, startClock);
  let end = fromFields(day, endClock);
  // An end before its start is on the next day: work over midnight.
  if (start && end && end <= start && endClock !== startClock)
    end = addDays(end, 1);
  if (start === exact.start && endClock === clockOf(exact.end)) end = exact.end;
  const times =
    start && end
      ? { start: start.toISOString(), end: end.toISOString() }
      : undefined;
  const seconds = times ? secondsOf(times) : 0;

  const moveTo = (next: string) => {
    setDay(next);
    const days = Math.round(
      (+dayFromKey(next) - +dayFromKey(localDayKey(exact.start))) / 864e5,
    );
    // Not a number while the date is half typed.
    if (days)
      setExact(({ start, end }) => ({
        start: addDays(start, days),
        end: addDays(end, days),
      }));
  };
  /**
   * The end by the duration that is typed; undefined when that says nothing
   * new. One that can't be read is written back as it was.
   */
  const endTyped = (field: HTMLInputElement) => {
    const typed = parseDuration(field.value);
    if (start && typed && typed !== seconds && typed < 86_400)
      return new Date(+start + typed * 1000);
    field.value = formatDuration(seconds);
    return undefined;
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || !start || !times || seconds === 0) return;
    // After Enter in the duration, the field was not left yet.
    const field = lengthField.current!;
    const typed = field.value;
    const end = endTyped(field);
    // What can't be read is written back, and nothing is saved before it is seen.
    if (!end && typed !== field.value && parseDuration(typed) !== seconds)
      return;
    const span = end ? { ...times, end: end.toISOString() } : times;
    const { description, projectId, billable, tags } = what;
    const values = {
      description: description.trim(),
      projectId: projectId ?? null,
      billable,
      tags,
    };
    run(async () => {
      if (!entry) await log.add(values, span);
      else {
        const patch = changed(entry, { ...values, ...span });
        if (!isEmpty(patch)) await log.update([entry.id], patch);
      }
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
            onPick={change}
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
              onChange={(e) => moveTo(e.target.value)}
            />
          </label>
          <label className="tt-field">
            Duration
            <input
              // Written anew when the times change it.
              key={seconds}
              ref={lengthField}
              className="tt-input tabular-nums"
              defaultValue={formatDuration(seconds)}
              title="For example 1:30, 1.5 or 90m"
              onBlur={(e) => {
                const end = endTyped(e.target);
                if (!start || !end) return;
                setExact({ start, end });
                setEndClock(clockOf(end));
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
