import type { Action } from "document-model";
import {
  Timesheet,
  type RunningEntry,
  type TimeEntry,
} from "document-models/timesheet";
import { expect, it } from "vitest";
import type { Held } from "./api.js";
import { catchUp, note } from "./catch-up.js";

const { startTimer, stopTimer, updateTimer, discardTimer } = Timesheet.actions;
const { addEntry, updateEntry, deleteEntry } = Timesheet.actions;

const at = (time: string) => `2026-12-29T${time}:00.000Z`;
const timer = (id: string, start: string): RunningEntry => ({
  id,
  description: id,
  projectId: null,
  start: at(start),
  billable: false,
  tags: [],
});
const entry = (id: string, start: string, end: string): TimeEntry => ({
  ...timer(id, start),
  end: at(end),
});
const sheet = (
  running: RunningEntry | null,
  ...entries: TimeEntry[]
): Held => ({
  running,
  entries,
});
const none = sheet(null);
const typesOf = (actions: Action[]) => actions.map(({ type }) => type);

/** What the document model itself makes of the actions. */
function reduced(held: Held, actions: readonly Action[]): Held {
  let doc = Timesheet.utils.createDocument();
  const { entries, running } = held;
  if (entries.length > 0)
    doc = Timesheet.reducer(doc, Timesheet.actions.addEntries({ entries }));
  if (running) doc = Timesheet.reducer(doc, startTimer(running));
  for (const action of actions)
    doc = Timesheet.reducer(
      doc,
      action as Parameters<typeof Timesheet.reducer>[1],
    );
  expect(doc.operations.global.flatMap(({ error }) => error ?? [])).toEqual([]);
  const { global } = doc.state;
  return { entries: global.entries, running: global.running };
}

/** Changes made while `held` was shown, on the sheet as it is `now`. */
function caught(held: Held, now: Held, ...actions: Action[]) {
  const due = catchUp(now, note(held, actions));
  // What the views show is what the server will have.
  expect(due.sheet).toEqual(reduced(now, due.actions));
  return due;
}

const X = timer("x", "09:00");
const Y = timer("y", "10:00");
/** Runs on another device. */
const Z = timer("z", "09:30");
const stopX = stopTimer({ end: at(`10:00`) });

it("makes every change as the document model does", () => {
  const a = entry(`a`, `07:00`, `08:00`);
  const held = sheet(X, a, entry(`b`, `08:00`, `09:00`));
  const actions = [
    updateTimer({ description: `more`, tags: [`t`] }),
    stopX,
    startTimer(Y),
    addEntry(entry(`c`, `05:00`, `06:00`)),
    updateEntry({ id: `a`, end: at(`08:30`), projectId: `p` }),
    deleteEntry({ id: `b` }),
    discardTimer({}),
  ];
  const due = caught(held, held, ...actions);
  expect(typesOf(due.actions)).toEqual(typesOf(actions));
  expect(due.missed).toBe(false);
});

const longerText = updateTimer({ description: `more` });
it.each([
  ["a stop", sheet(X), [stopX]],
  ["a start", none, [startTimer(X)]],
  ["a start and its stop", none, [startTimer(X), stopX]],
  ["the next timer", sheet(X), [stopX, startTimer(Y)]],
  ["an entry", none, [addEntry(entry("a", "07:00", "08:00"))]],
  ["a text", sheet(X), [longerText]],
])("doesn’t send %s again that arrived without an answer", (_, held, all) => {
  const due = caught(held, reduced(held, all), ...all);
  expect(due.actions).toEqual([]);
  expect(due.missed).toBe(false);
});

it("sends only what is missing", () => {
  const now = reduced(sheet(X), [stopX]);
  const due = caught(sheet(X), now, stopX, startTimer(Y));
  expect(typesOf(due.actions)).toEqual([`START_TIMER`]);
});

it("never stops or discards the timer that another device started since", () => {
  const now = sheet(Z, entry(`x`, `09:00`, `09:30`));
  for (const action of [stopX, discardTimer({})]) {
    const due = caught(sheet(X), now, action);
    expect(due.actions).toEqual([]);
    expect(due.sheet.running?.id).toBe(`z`);
    expect(due.missed).toBe(true);
  }
});

it("puts a text on the entry that the timer became elsewhere", () => {
  const now = sheet(null, entry(`x`, `09:00`, `09:30`));
  const due = caught(sheet(X), now, longerText);
  expect(due.sheet.entries[0]?.description).toBe(`more`);
});

it("keeps the time of a timer that ran here while one was started elsewhere", () => {
  const due = caught(none, sheet(Z), startTimer(X), stopX);
  expect(due.sheet.running?.id).toBe(`z`);
  expect(due.sheet.entries).toEqual([entry(`x`, `09:00`, `10:00`)]);
  const gone = caught(none, sheet(Z), startTimer(X), discardTimer({}));
  expect(gone.sheet.entries).toEqual([]);
});

it("ends an older timer from elsewhere when the one here began", () => {
  const due = caught(none, sheet(timer(`old`, `08:00`)), startTimer(X));
  expect(due.sheet.running?.id).toBe(`x`);
  expect(due.sheet.entries).toEqual([entry(`old`, `08:00`, `09:00`)]);
});

it("says so when an entry is gone, and deletes nothing twice", () => {
  const held = sheet(null, entry(`a`, `07:00`, `08:00`));
  const longer = updateEntry({ id: `a`, end: at(`09:00`) });
  expect(caught(held, none, longer).missed).toBe(true);
  const due = caught(held, none, deleteEntry({ id: `a` }));
  expect(due).toMatchObject({ actions: [], missed: false });
});
