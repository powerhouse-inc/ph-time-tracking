import { Play, Plus, Square, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import type { Details } from "../lib/api.js";
import { recentWork } from "../lib/entries.js";
import { useMyTime, useWorkspace } from "../lib/space.js";
import { formatDuration, secondsOf } from "../lib/time.js";
import { useBusy } from "../lib/use-busy.js";
import { useNow } from "../lib/use-now.js";
import { EntryDialog } from "./entry-dialog.js";
import { Confirm } from "./modal.js";
import { BillableToggle, ProjectPicker, TagPicker } from "./pickers.js";
import { Dot } from "./ui.js";

const NOTHING: Details = {
  description: "",
  projectId: null,
  billable: false,
  tags: [],
};

/** The timer, over every page: what it is for, how long it runs, and one button. */
export function TimerBar() {
  const { running, log } = useMyTime();
  const [next, setNext] = useState<Details>(NOTHING);
  const [busy, run] = useBusy();
  const [adding, setAdding] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  if (!log) return null;

  const what: Details = running ?? next;
  const change = (patch: Partial<Details>) => {
    if (running) void log.changeRunning(patch);
    else setNext((details) => ({ ...details, ...patch }));
  };
  const start = (details: Details) =>
    run(() => log.start(details, !!running).then(() => setNext(NOTHING)));

  return (
    <div className="tt-timerbar">
      <Description
        key={running?.id ?? "next"}
        value={what.description}
        onChange={(description) => change({ description })}
        onPick={(details) => change(details)}
        onEnter={(description) => {
          if (!running && !busy) start({ ...next, description });
        }}
      />
      <div className="flex min-w-0 items-center gap-1">
        <ProjectPicker
          value={what.projectId}
          className="max-w-44 xl:max-w-72!"
          onPick={(projectId, billable = what.billable) =>
            change({ projectId, billable })
          }
        />
        <TagPicker value={what.tags} onPick={(tags) => change({ tags })} />
        <BillableToggle
          value={what.billable}
          onPick={(billable) => change({ billable })}
        />
      </div>
      <div className="ml-auto flex items-center gap-2">
        {running ? (
          <>
            <Clock since={running.start} />
            <button
              type="button"
              className="tt-icon-btn"
              aria-label="Discard the timer"
              title="Discard the timer"
              disabled={busy}
              onClick={() => setDiscarding(true)}
            >
              <Trash2 size={16} />
            </button>
            <button
              type="button"
              className="tt-round"
              data-running
              aria-label="Stop the timer"
              title="Stop the timer"
              disabled={busy}
              onClick={() => run(log.stop)}
            >
              <Square size={14} fill="currentColor" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="tt-icon-btn"
              aria-label="Add time by hand"
              title="Add time by hand"
              onClick={() => setAdding(true)}
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              className="tt-round"
              aria-label="Start the timer"
              title="Start the timer"
              disabled={busy}
              onClick={() => start(next)}
            >
              <Play size={16} fill="currentColor" className="ml-0.5" />
            </button>
          </>
        )}
      </div>
      {adding && (
        <EntryDialog
          log={log}
          details={next}
          onSaved={() => setNext(NOTHING)}
          onClose={() => setAdding(false)}
        />
      )}
      {discarding && (
        <Confirm
          title="Discard this timer?"
          action="Discard"
          onClose={() => setDiscarding(false)}
          onConfirm={() => run(log.discard)}
        >
          The time since you started it isn’t kept.
        </Confirm>
      )}
    </div>
  );
}

function Clock({ since }: { since: string }) {
  const now = useNow(1000);
  return (
    <span
      role="timer"
      className="text-lg font-semibold text-tt-text tabular-nums"
    >
      {formatDuration(
        secondsOf({ start: since, end: new Date(now).toISOString() }),
      )}
    </span>
  );
}

/** The text of the timer, with what the person did lately under it. */
function Description({
  value,
  onChange,
  onPick,
  onEnter,
}: {
  value: string;
  onChange: (description: string) => void;
  /** Takes over a former entry's text, project, tags and billable. */
  onPick: (details: Details) => void;
  onEnter: (description: string) => void;
}) {
  const id = useId();
  const { entries } = useMyTime();
  const { projects } = useWorkspace();
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(-1);
  // Follows a change made elsewhere, such as in another tab.
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setText(value);
  }
  const recent = open ? recentWork(entries, text) : [];
  const save = () => {
    setOpen(false);
    if (text.trim() !== value) onChange(text.trim());
  };
  const pick = ({ description, projectId, billable, tags }: Details) => {
    setOpen(false);
    setText(description);
    onPick({ description, projectId, billable, tags });
  };

  return (
    <div className="relative min-w-0 flex-1 basis-full md:basis-40!">
      <input
        className="tt-timer-text"
        role="combobox"
        aria-expanded={recent.length > 0}
        aria-controls={id}
        aria-activedescendant={at >= 0 ? `${id}-${at}` : undefined}
        aria-label="What are you working on?"
        placeholder="What are you working on?"
        autoComplete="off"
        value={text}
        onFocus={() => setOpen(true)}
        onBlur={save}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          setAt(-1);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown")
            setAt(Math.min(at + 1, recent.length - 1));
          else if (event.key === "ArrowUp") setAt(Math.max(at - 1, -1));
          else if (event.key === "Escape") setOpen(false);
          else if (event.key === "Enter") {
            const chosen = recent[at];
            if (chosen) pick(chosen);
            else {
              save();
              onEnter(text.trim());
            }
          } else return;
          event.preventDefault();
        }}
      />
      {recent.length > 0 && (
        <ul
          id={id}
          role="listbox"
          aria-label="Recent entries"
          className="tt-suggestions"
        >
          {recent.map((entry, index) => {
            const project = projects.find((p) => p.id === entry.projectId);
            return (
              <li
                key={entry.id}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === at}
                data-active={index === at}
                className="tt-option"
                // Before the field is left, which would close the list.
                onPointerDown={(event) => {
                  event.preventDefault();
                  pick(entry);
                }}
              >
                <span className="min-w-0 truncate">{entry.description}</span>
                {project && (
                  <span className="flex min-w-0 items-center gap-1.5 text-xs text-tt-muted">
                    <Dot color={project.color} />
                    <span className="truncate">{project.name}</span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
