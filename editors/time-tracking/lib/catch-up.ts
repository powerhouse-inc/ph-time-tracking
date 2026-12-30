/**
 * Changes to a timesheet that the server hasn’t confirmed: how the sheet looks
 * with them, and which of them are still due once the server answers again.
 *
 * Some may have arrived although no answer came back, and another device may
 * have changed the sheet meanwhile. So each is looked for in the sheet as it is
 * by then, and only what is missing there is sent.
 */
import type { Action } from "document-model";
import {
  Timesheet,
  type RunningEntry,
  type TimeEntry,
} from "document-models/timesheet";
import type { Held } from "./api.js";
import { changed, isEmpty } from "./changed.js";

/** An action, and the timer that ran when it was made: a stop doesn’t name the one it means. */
export interface Change {
  action: Action;
  timer?: string;
}

/** Notes which timer each action means; as plain data, to be stored. */
export function note({ running }: Held, actions: readonly Action[]): Change[] {
  let timer = running?.id;
  return (JSON.parse(JSON.stringify(actions)) as Action[]).map((action) => {
    const change = { action, timer };
    const { type, input } = action;
    if (type === "START_TIMER") timer = (input as RunningEntry).id;
    if (type === "STOP_TIMER" || type === "DISCARD_TIMER") timer = undefined;
    return change;
  });
}

const sheet = Timesheet.actions;

export function catchUp(held: Held, changes: readonly Change[]) {
  const entries = new Map(held.entries.map((entry) => [entry.id, entry]));
  let running = held.running ?? undefined;
  const actions: Action[] = [];
  /** Timers that became entries at once, as a newer one runs on another device. */
  const ended = new Set<string>();
  let missed = false;

  const update = (id: string, patch: Partial<TimeEntry>) => {
    const entry = entries.get(id);
    if (!entry) {
      missed = true;
      return;
    }
    const due = changed(entry, patch);
    if (isEmpty(due)) return;
    entries.set(id, { ...entry, ...due });
    actions.push(sheet.updateEntry({ id, ...due }));
  };
  const stop = (timer: RunningEntry, end: string, action: Action) => {
    entries.set(timer.id, { ...timer, end });
    running = undefined;
    actions.push(action);
  };

  const steps: Record<string, (action: Action, timer: string) => void> = {
    START_TIMER(action) {
      const next = action.input as RunningEntry;
      if (running?.id === next.id || entries.has(next.id)) return;
      if (running && Date.parse(running.start) > Date.parse(next.start)) {
        const entry = { ...next, end: running.start };
        entries.set(entry.id, entry);
        ended.add(entry.id);
        actions.push(sheet.addEntry(entry));
        return;
      }
      if (running)
        stop(running, next.start, sheet.stopTimer({ end: next.start }));
      running = next;
      actions.push(action);
    },
    UPDATE_TIMER(action, timer) {
      const patch = action.input as Partial<RunningEntry>;
      if (running?.id !== timer) return update(timer, patch);
      const due = changed(running, patch);
      if (isEmpty(due)) return;
      running = { ...running, ...due };
      actions.push(sheet.updateTimer(due));
    },
    STOP_TIMER(action, timer) {
      const { end } = action.input as TimeEntry;
      if (running?.id === timer) stop(running, end, action);
      else if (ended.has(timer)) update(timer, { end });
      else if (entries.get(timer)?.end !== end) missed = true;
    },
    DISCARD_TIMER(action, timer) {
      if (running?.id === timer) {
        running = undefined;
        actions.push(action);
      } else if (ended.has(timer) && entries.delete(timer))
        actions.push(sheet.deleteEntry({ id: timer }));
      else if (entries.has(timer)) missed = true;
    },
    ADD_ENTRY(action) {
      const entry = action.input as TimeEntry;
      if (entries.has(entry.id)) return;
      entries.set(entry.id, entry);
      actions.push(action);
    },
    UPDATE_ENTRY(action) {
      const { id, ...patch } = action.input as TimeEntry;
      update(id, patch);
    },
    DELETE_ENTRY(action) {
      if (entries.delete((action.input as TimeEntry).id)) actions.push(action);
    },
  };
  for (const { action, timer = "" } of changes)
    steps[action.type]?.(action, timer);

  return {
    /** What is still to be sent. */
    actions,
    /** The sheet with all of it. */
    sheet: { entries: [...entries.values()], running: running ?? null },
    /** Whether something can’t be done any more: its entry or timer is gone. */
    missed,
  };
}
