import { useMemo } from "react";
import { useDriveWritable } from "../data/drive-data.js";
import { ensureTimesheet } from "./api.js";
import { useAuth } from "./auth.js";
import { useMyTimesheet, useWorkspace } from "./hooks.js";
import { durationSeconds, startOfWeek } from "./time.js";

/** The signed-in person's own hours, and what they need to log more. */
export function useMyTime() {
  const { user } = useAuth();
  const writable = useDriveWritable();
  const { data: workspace } = useWorkspace();
  const { timesheet } = useMyTimesheet(user?.address);
  const entries = useMemo(() => timesheet?.entries ?? [], [timesheet]);
  const weekStart = startOfWeek().getTime();
  const weekSeconds = entries
    .filter((entry) => new Date(entry.start).getTime() >= weekStart)
    .reduce((sum, entry) => sum + durationSeconds(entry.start, entry.end), 0);
  return {
    entries,
    running: timesheet?.running ?? null,
    projects: workspace?.projects ?? [],
    weekSeconds,
    canLog: writable && !!user,
    /** The person's timesheet; made at their first entry, not when they only look. */
    sheetId: async (): Promise<string> => {
      if (timesheet) return timesheet.id;
      if (!user) throw new Error("Sign in to log time.");
      return ensureTimesheet(user.address, user.name);
    },
  };
}
