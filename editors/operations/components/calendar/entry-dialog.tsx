import { useState, type SubmitEvent } from "react";
import type { RawEntry } from "../../lib/types.js";
import {
  durationSeconds,
  formatDurationShort,
  localDayKey,
} from "../../lib/time.js";
import { clockOf, fromFields } from "../../lib/calendar/time.js";
import type { WorkspaceProject } from "../../lib/types.js";
import { Modal } from "../modal.js";
import { ProjectOptions } from "../project-options.js";

export interface EntryValues {
  description: string;
  projectId: string | null;
  billable: boolean;
  start: string;
  end: string;
}

/** Adds an entry, or changes one that exists. */
export function EntryDialog({
  entry,
  span,
  projects,
  onSave,
  onDelete,
  onClose,
}: {
  /** The entry to change; without one the dialog adds a new entry. */
  entry?: RawEntry;
  span: { start: string; end: string };
  projects: WorkspaceProject[];
  onSave: (values: EntryValues) => Promise<void>;
  onDelete?: () => Promise<void>;
  onClose: () => void;
}) {
  const from = new Date(entry?.start ?? span.start);
  const to = new Date(entry?.end ?? span.end);
  const [description, setDescription] = useState(entry?.description ?? "");
  const [projectId, setProjectId] = useState(entry?.projectId ?? "");
  const [billable, setBillable] = useState(entry?.billable ?? true);
  const [day, setDay] = useState(localDayKey(from));
  const [startClock, setStartClock] = useState(clockOf(from));
  const [endClock, setEndClock] = useState(clockOf(to));
  const [busy, setBusy] = useState(false);

  // An untouched time keeps its seconds, which the fields don't show.
  const start =
    day === localDayKey(from) && startClock === clockOf(from)
      ? from
      : fromFields(day, startClock);
  let end = fromFields(day, endClock);
  // An end before its start is on the next day: work over midnight.
  if (start && end && end <= start && endClock !== startClock) {
    end = new Date(end);
    end.setDate(end.getDate() + 1);
  }
  if (start && end && start === from && endClock === clockOf(to)) end = to;
  const seconds =
    start && end ? durationSeconds(start.toISOString(), end.toISOString()) : 0;

  const during = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || !start || !end || seconds === 0) return;
    void during(() =>
      onSave({
        description: description.trim() || "(no description)",
        projectId: projectId || null,
        billable,
        start: start.toISOString(),
        end: end.toISOString(),
      }),
    );
  };

  return (
    <Modal title={entry ? "Edit entry" : "Add entry"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="ops-label">What did you work on?</span>
          <input
            autoFocus
            className="ops-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="ops-label">Project</span>
          <select
            className="ops-input"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <ProjectOptions projects={projects} current={projectId} />
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.3fr_1fr_1fr]!">
          <label className="col-span-2 flex flex-col gap-1.5 sm:col-span-1!">
            <span className="ops-label">Day</span>
            <input
              type="date"
              required
              className="ops-input"
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="ops-label">From</span>
            <input
              type="time"
              required
              className="ops-input"
              value={startClock}
              onChange={(e) => setStartClock(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="ops-label">To</span>
            <input
              type="time"
              required
              className="ops-input"
              value={endClock}
              onChange={(e) => setEndClock(e.target.value)}
            />
          </label>
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-ops-mist-200">
            <input
              type="checkbox"
              checked={billable}
              onChange={(e) => setBillable(e.target.checked)}
              className="accent-ops-magenta"
            />
            Billable
          </label>
          <span className="text-ops-mist-300 tabular-nums">
            {seconds > 0
              ? formatDurationShort(seconds)
              : "The end must be after the start"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {onDelete && (
            <button
              type="button"
              className="ops-btn text-ops-bad"
              disabled={busy}
              onClick={() => void during(onDelete)}
            >
              Delete
            </button>
          )}
          <button
            type="button"
            className="ops-btn-ghost ml-auto"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="ops-btn-primary"
            disabled={busy || seconds === 0}
          >
            {entry ? "Save" : "Add entry"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
