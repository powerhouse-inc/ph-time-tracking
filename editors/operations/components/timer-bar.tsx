import { Play, Square } from "lucide-react";
import { useEffect, useState, type SubmitEvent } from "react";
import { durationSeconds, formatClock } from "../lib/time.js";
import type { RawRunning, WorkspaceProject } from "../lib/types.js";
import { Confirm } from "./modal.js";
import { ProjectOptions } from "./project-options.js";

export interface StartValues {
  description: string;
  projectId: string | null;
  billable: boolean;
}

/** The live timer: what it is for, how long it runs, and one button. */
export function TimerBar({
  running,
  projects,
  onStart,
  onStop,
  onDiscard,
  busy,
}: {
  running: RawRunning | null;
  projects: WorkspaceProject[];
  onStart: (values: StartValues) => Promise<void>;
  onStop: () => Promise<void>;
  onDiscard: () => Promise<void>;
  busy: boolean;
}) {
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [billable, setBillable] = useState(true);
  const [discarding, setDiscarding] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy) return;
    void (running
      ? onStop()
      : onStart({
          description: description.trim() || "(no description)",
          projectId: projectId || null,
          billable,
        }));
  };

  if (running) {
    const project = projects.find((p) => p.localId === running.projectId);
    return (
      <form
        onSubmit={submit}
        className="ops-card flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3"
      >
        <div className="min-w-0 flex-1 basis-48">
          <div className="truncate font-semibold text-ops-mist-100">
            {running.description}
          </div>
          <div className="truncate text-xs text-ops-mist-300">
            {project?.name ?? "No project"} ·{" "}
            {running.billable ? "Billable" : "Not billable"}
          </div>
        </div>
        <span
          role="timer"
          className="text-2xl font-semibold text-ops-mist-100 tabular-nums"
        >
          {formatClock(
            durationSeconds(running.start, new Date(now).toISOString()),
          )}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="ops-btn text-ops-mist-300"
            disabled={busy}
            onClick={() => setDiscarding(true)}
          >
            Discard
          </button>
          <button type="submit" className="ops-btn-danger" disabled={busy}>
            <Square size={14} fill="currentColor" /> Stop
          </button>
        </div>
        {discarding && (
          <Confirm
            title="Discard this timer?"
            action="Discard"
            onClose={() => setDiscarding(false)}
            onConfirm={() => void onDiscard()}
          >
            The time since you started it isn’t kept.
          </Confirm>
        )}
      </form>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="ops-card flex flex-wrap items-center gap-3 px-4 py-3"
    >
      <input
        className="ops-input min-w-0 flex-1 basis-60"
        aria-label="What are you working on?"
        placeholder="What are you working on?"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <select
        aria-label="Project"
        className="ops-input min-w-0 flex-1 basis-36 md:flex-none! md:basis-48!"
        value={projectId}
        onChange={(e) => {
          setProjectId(e.target.value);
          const picked = projects.find((p) => p.localId === e.target.value);
          if (picked) setBillable(picked.billable);
        }}
      >
        <ProjectOptions projects={projects} current={projectId} />
      </select>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-ops-mist-200">
        <input
          type="checkbox"
          checked={billable}
          onChange={(e) => setBillable(e.target.checked)}
          className="accent-ops-magenta"
        />
        Billable
      </label>
      <button type="submit" className="ops-btn-primary" disabled={busy}>
        <Play size={14} fill="currentColor" /> Start
      </button>
    </form>
  );
}
