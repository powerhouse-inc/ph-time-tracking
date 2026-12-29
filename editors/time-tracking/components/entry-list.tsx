import {
  ChevronDown,
  Copy,
  MoreVertical,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import type { TimeEntry } from "document-models/timesheet";
import { useState } from "react";
import type { Details, TimeLog } from "../lib/api.js";
import { daysOf, removeEntries } from "../lib/entries.js";
import {
  dayName,
  formatDuration,
  formatTimeOfDay,
  totalSeconds,
} from "../lib/time.js";
import { BillableToggle, ProjectPicker, TagPicker } from "./pickers.js";
import { MenuItem, Popover } from "./popover.js";
import { InlineText } from "./ui.js";

/** This many days show at first; the rest on request, so years of entries stay quick. */
const DAYS_SHOWN = 14;

/** Logged time by day, newest first. Everything but the times is changed in place. */
export function EntryList({
  entries,
  log,
  timing,
  onEdit,
}: {
  entries: readonly TimeEntry[];
  log: TimeLog;
  /** Whether the timer runs; starting another entry stops it first. */
  timing: boolean;
  onEdit: (entry: TimeEntry) => void;
}) {
  const [shown, setShown] = useState(DAYS_SHOWN);
  const days = daysOf(entries);
  return (
    <div className="flex flex-col gap-5">
      {days.slice(0, shown).map(({ key, entries: own, groups }) => (
        <section key={key} className="tt-card" aria-label={dayName(key)}>
          <header className="flex items-center justify-between border-b border-tt-line px-4 py-3">
            <h2 className="font-semibold text-tt-text">{dayName(key)}</h2>
            <span className="font-semibold text-tt-text tabular-nums">
              {formatDuration(totalSeconds(own))}
            </span>
          </header>
          {groups.map((group) => (
            <EntryGroup
              // The oldest stays when the same work is done again.
              key={group.at(-1)!.id}
              entries={group}
              log={log}
              timing={timing}
              onEdit={onEdit}
            />
          ))}
        </section>
      ))}
      {days.length > shown && (
        <button
          type="button"
          className="tt-btn-ghost self-center"
          onClick={() => setShown((n) => n + 30)}
        >
          Show earlier days
        </button>
      )}
    </div>
  );
}

type RowProps = {
  entries: TimeEntry[];
  log: TimeLog;
  timing: boolean;
  onEdit: (entry: TimeEntry) => void;
};

/** Entries for the same work on one day: one row, which opens into them all. */
function EntryGroup(props: RowProps) {
  const [open, setOpen] = useState(false);
  const { entries } = props;
  if (entries.length === 1) return <EntryRow {...props} />;
  return (
    <>
      <EntryRow {...props} open={open} onToggle={() => setOpen((o) => !o)} />
      {open &&
        entries.map((entry) => (
          <EntryRow key={entry.id} {...props} entries={[entry]} inside />
        ))}
    </>
  );
}

function EntryRow({
  entries,
  log,
  timing,
  onEdit,
  open = false,
  onToggle,
  inside = false,
}: RowProps & {
  open?: boolean;
  /** Given for a row that stands for several entries. */
  onToggle?: () => void;
  inside?: boolean;
}) {
  const entry = entries[0]!;
  const { description, projectId, billable, tags } = entry;
  const name = description || "the entry without a description";
  const change = (patch: Partial<Details>) =>
    void log.update(
      entries.map(({ id }) => id),
      patch,
    );
  const openTimes = onToggle ?? (() => onEdit(entry));
  return (
    <div
      className={`tt-row ${inside ? "bg-tt-page" : ""}`}
      data-entry={entry.id}
    >
      {onToggle ? (
        <button
          type="button"
          className="tt-count"
          aria-expanded={open}
          aria-label={`${entries.length} entries for ${name}`}
          onClick={onToggle}
        >
          {entries.length}
        </button>
      ) : (
        inside && <span className="w-7 flex-none" />
      )}
      <div className="flex min-w-0 flex-1 flex-col md:flex-row! md:items-center! md:gap-2!">
        <InlineText
          className="md:min-w-40! md:flex-1!"
          label="Description"
          placeholder="Add a description"
          value={description}
          onSave={(value) => change({ description: value })}
        />
        <ProjectPicker
          value={projectId}
          className="max-w-full self-start md:max-w-56! md:self-center!"
          onPick={(id) => change({ projectId: id })}
        />
      </div>
      <div className="hidden items-center md:flex!">
        <TagPicker value={tags} onPick={(next) => change({ tags: next })} />
        <BillableToggle
          value={billable}
          onPick={(next) => change({ billable: next })}
        />
      </div>
      <button
        type="button"
        className="tt-times"
        aria-label={
          onToggle
            ? `Show all entries for ${name}`
            : `Edit the times of ${name}`
        }
        onClick={openTimes}
      >
        <span className="hidden text-tt-muted lg:inline!">
          {formatTimeOfDay(entries.at(-1)!.start)} –{" "}
          {formatTimeOfDay(entry.end)}
        </span>
        <span className="w-16 text-right font-medium text-tt-text">
          {formatDuration(totalSeconds(entries))}
        </span>
      </button>
      <button
        type="button"
        className="tt-icon-btn"
        aria-label={`Continue ${name}`}
        title="Continue"
        onClick={() => void log.start(entry, timing)}
      >
        <Play size={16} fill="currentColor" />
      </button>
      <Popover
        label={`More for ${name}`}
        className="tt-icon-btn"
        trigger={<MoreVertical size={16} />}
      >
        {(close) => (
          <div className="flex w-44 flex-col">
            {onToggle ? (
              <MenuItem
                onPick={() => {
                  close();
                  onToggle();
                }}
              >
                <ChevronDown size={16} /> {open ? "Close" : "Show"} entries
              </MenuItem>
            ) : (
              <>
                <MenuItem
                  onPick={() => {
                    close();
                    onEdit(entry);
                  }}
                >
                  <Pencil size={16} /> Edit
                </MenuItem>
                <MenuItem
                  onPick={() => {
                    close();
                    void log.add(entry, entry);
                  }}
                >
                  <Copy size={16} /> Duplicate
                </MenuItem>
              </>
            )}
            <MenuItem
              danger
              onPick={() => {
                close();
                void removeEntries(log, entries);
              }}
            >
              <Trash2 size={16} /> Delete{" "}
              {entries.length > 1 && `all ${entries.length}`}
            </MenuItem>
          </div>
        )}
      </Popover>
    </div>
  );
}
