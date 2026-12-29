import type { TimeEntry } from "document-models/timesheet";
import { useState } from "react";
import { EntryDialog } from "../components/entry-dialog.js";
import { EntryList } from "../components/entry-list.js";
import { TimeHeader } from "../components/time-header.js";
import { EmptyState } from "../components/ui.js";
import { useMyTime } from "../lib/space.js";

export default function TimerPage() {
  const { entries, running, log } = useMyTime();
  const [editing, setEditing] = useState<TimeEntry>();
  return (
    <>
      <h1 className="sr-only">Timer</h1>
      <TimeHeader />
      {!log ? (
        <EmptyState title="You can’t track time here">
          <p>An admin of the space can give you that right.</p>
        </EmptyState>
      ) : entries.length === 0 ? (
        <EmptyState
          title={running ? "Your timer is running" : "Nothing tracked yet"}
        >
          <p>
            Write above what you are working on and press the pink button.
            Forgot to? Add the time by hand with +.
          </p>
        </EmptyState>
      ) : (
        <EntryList
          entries={entries}
          log={log}
          timing={!!running}
          onEdit={setEditing}
        />
      )}
      {editing && log && (
        <EntryDialog
          log={log}
          entry={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
