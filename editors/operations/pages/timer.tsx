import { useState } from "react";
import { EntryDialog } from "../components/calendar/entry-dialog.js";
import { EntryList } from "../components/entry-list.js";
import { TimerBar } from "../components/timer-bar.js";
import { PageHeader, WeekTotal } from "../components/ui.js";
import { timesheetApi } from "../lib/api.js";
import { useMyTime } from "../lib/my-time.js";
import type { RawEntry } from "../lib/types.js";

export default function TimerPage() {
  const { entries, running, projects, weekSeconds, canLog, sheetId } =
    useMyTime();
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<RawEntry>();

  const during = async (work: (sheet: string) => Promise<void>) => {
    setBusy(true);
    try {
      await work(await sheetId());
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Timer"
        subtitle="Start it when you begin, stop it when you’re done."
        action={<WeekTotal seconds={weekSeconds} />}
      />
      {canLog && (
        <TimerBar
          key={running?.id ?? "idle"}
          running={running}
          projects={projects}
          busy={busy}
          onStart={(values) =>
            during((sheet) => timesheetApi.startTimer(sheet, values))
          }
          onStop={() => during((sheet) => timesheetApi.stopTimer(sheet))}
          onDiscard={() => during((sheet) => timesheetApi.discardTimer(sheet))}
        />
      )}
      <EntryList
        entries={entries}
        projects={projects}
        onOpen={canLog ? setEditing : undefined}
        onAgain={
          canLog && !running && !busy
            ? ({ description, projectId, billable }) =>
                during((sheet) =>
                  timesheetApi.startTimer(sheet, {
                    description,
                    projectId,
                    billable,
                  }),
                )
            : undefined
        }
      />
      {editing && (
        <EntryDialog
          entry={editing}
          span={editing}
          projects={projects}
          onClose={() => setEditing(undefined)}
          onSave={async (values) =>
            timesheetApi.updateEntry(await sheetId(), editing.id, values)
          }
          onDelete={async () =>
            timesheetApi.deleteEntry(await sheetId(), editing.id)
          }
        />
      )}
    </>
  );
}
