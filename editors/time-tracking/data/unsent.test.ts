import type { Action, PHDocument } from "document-model";
import { Timesheet } from "document-models/timesheet";
import { TimetrackingWorkspace } from "document-models/timetracking-workspace";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { timeLog } from "../lib/api.js";
import { catchUp, note } from "../lib/catch-up.js";
import { connect } from "./connection.js";
import { createLiveDrive, type DriveSource } from "./live-drive.js";
import { createUnsent, SLOW_MS } from "./unsent.js";

const START = "2026-12-29T09:00:00.000Z";
const STOPPED = "2026-12-29T10:00:00.000Z";
const NAME = "server drive ada";
const ada = { address: `0xa`, name: `Ada` };
const details = { description: ``, projectId: null, billable: false, tags: [] };

type Mode = "up" | "offline" | "reply lost";
/** A Switchboard with one sheet and a workspace, and a way to it that can fail. */
function switchboard() {
  let sheet = Timesheet.reducer(
    Timesheet.utils.createDocument(),
    Timesheet.actions.startTimer({ id: `x`, start: START, ...details }),
  );
  let workspace = TimetrackingWorkspace.utils.createDocument();
  const ids = { sheet: sheet.header.id, workspace: workspace.header.id };
  const nodes = Object.values(ids).map((id) => ({ id, kind: `file` }));
  const drive = {
    header: { id: `drive`, revision: { document: 1 } },
    state: { global: { nodes } },
  } as unknown as PHDocument;
  const all = (): PHDocument[] => [sheet, workspace] as PHDocument[];
  const online = async () => {
    await Promise.resolve();
    if (there.mode === `offline`) throw new TypeError(`Failed to fetch`);
  };
  const apply = (id: string, actions: readonly Action[]) => {
    const before = sheet.operations.global.length;
    for (const action of JSON.parse(JSON.stringify(actions)) as never[])
      if (id === ids.sheet) sheet = Timesheet.reducer(sheet, action);
      else workspace = TimetrackingWorkspace.reducer(workspace, action);
    if (id !== ids.sheet) return workspace as PHDocument;
    const global = sheet.operations.global.slice(before);
    return { ...sheet, operations: { global } } as unknown as PHDocument;
  };
  const source: DriveSource = {
    getDrive: vi.fn(() => online().then(() => drive)),
    revisions: vi.fn(() =>
      online().then(
        () => new Map(all().map(({ header }) => [header.id, header.revision])),
      ),
    ),
    getMany: vi.fn((asked: readonly string[]) =>
      online().then(() => all().filter((d) => asked.includes(d.header.id))),
    ),
    execute: vi.fn(async (id: string, actions: readonly Action[]) => {
      await online();
      const document = apply(id, actions);
      if (there.mode === `reply lost`) throw new TypeError(`Load failed`);
      return document;
    }),
  };
  const there = {
    mode: `up` as Mode,
    ids,
    source,
    apply,
    sheet: () => sheet.state.global,
    /** The changes that arrived, by type. */
    arrived: () =>
      sheet.operations.global.slice(1).map(({ action }) => action.type),
  };
  return there;
}

function browserStorage(): Storage {
  const kept = new Map<string, string>();
  return {
    get length() {
      return kept.size;
    },
    key: (i: number) => [...kept.keys()][i] ?? null,
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
    clear: () => kept.clear(),
  };
}

let there: ReturnType<typeof switchboard>;
let storage: Storage;
let last: Promise<unknown>;
/** The lock that the tabs of a browser share. */
const alone = (_: string, work: () => Promise<void>) => {
  const done = last.then(work, work);
  last = done;
  return done;
};

/** The app in one tab, with the drive open. */
async function tab(name = NAME) {
  const told: string[] = [];
  const live = createLiveDrive(`drive`, there.source, (document) =>
    unsent.shown(document),
  );
  const tell = (message: string) => void told.push(message);
  const unsent = createUnsent(name, live, there.source, tell, storage, alone);
  await live.refresh();
  const held = () => live.getSnapshot().documents ?? [];
  const drive = {
    documents: () => Promise.resolve(held()),
    held,
    create: () => Promise.reject(new Error(`not asked for`)),
    write: (id: string, actions: readonly Action[]) =>
      unsent.during(id, actions, () => live.write(id, actions)),
    keep: unsent.keep,
  };
  const global = <T>(wanted: string) => {
    const found = held().find(({ header }) => header.id === wanted)!;
    return (found.state as unknown as { global: T }).global;
  };
  return {
    told,
    unsent,
    drive,
    log: timeLog(ada, there.ids.sheet),
    sheet: () => global<ReturnType<typeof there.sheet>>(there.ids.sheet),
    currency: () => global<{ currency?: string }>(there.ids.workspace).currency,
    unsaved: () => !!live.getSnapshot().unsaved,
  };
}

let close: () => void = () => undefined;
const open = async (name?: string) => {
  const one = await tab(name);
  close();
  close = connect(one.drive);
  return one;
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(STOPPED);
  there = switchboard();
  storage = browserStorage();
  last = Promise.resolve();
});
afterEach(() => {
  close();
  vi.useRealTimers();
});

it("shows a stop at once, and sends it in one write without reading more", async () => {
  const app = await open();
  const asked = vi.mocked(there.source.getMany).mock.calls.length;
  const stopping = app.log.stop();
  expect(app.sheet().running).toBeNull();
  expect(app.sheet().entries).toMatchObject([{ id: `x`, end: STOPPED }]);
  expect(there.sheet().running).not.toBeNull();
  await stopping;
  expect(there.sheet()).toEqual(app.sheet());
  expect(there.source.execute).toHaveBeenCalledTimes(1);
  expect(there.source.getMany).toHaveBeenCalledTimes(asked);
  expect(app.unsaved()).toBe(false);
  expect(storage.length).toBe(0);
});

it("keeps a stop made in a tunnel, with its moment, and sends it once", async () => {
  const app = await open();
  there.mode = `offline`;
  await app.log.stop();
  expect(app.sheet().entries[0]?.end).toBe(STOPPED);
  expect(app.unsaved()).toBe(true);
  expect(storage.length).toBe(1);

  vi.setSystemTime(`2026-12-29T10:20:00.000Z`);
  await app.unsent.flush();
  expect(app.unsaved()).toBe(true);
  there.mode = `up`;
  await Promise.all([app.unsent.flush(), app.unsent.flush()]);
  await app.unsent.flush();
  expect(there.arrived()).toEqual([`STOP_TIMER`]);
  expect(there.sheet().entries).toMatchObject([{ id: `x`, end: STOPPED }]);
  expect(app.unsaved()).toBe(false);
  expect(app.told).toEqual([]);
  expect(storage.length).toBe(0);
});

it("sends what waits after a reload, but nothing of somebody else", async () => {
  const before = await open();
  there.mode = `offline`;
  await before.log.stop();
  await before.log.start({ ...details, description: `next` });

  there.mode = `up`;
  const other = await open(`server drive ben`);
  await other.unsent.flush();
  expect(there.arrived()).toEqual([]);

  const after = await open();
  await after.unsent.flush();
  expect(there.arrived()).toEqual([`STOP_TIMER`, `START_TIMER`]);
  expect(after.sheet().running?.description).toBe(`next`);
  expect(storage.length).toBe(0);
});

it("doesn’t send again what arrived without an answer", async () => {
  const app = await open();
  there.mode = `reply lost`;
  await app.log.stop();
  await app.log.add(details, { start: START, end: STOPPED });
  expect(app.unsaved()).toBe(true);
  there.mode = `up`;
  await app.unsent.flush();
  expect(there.arrived()).toEqual([`STOP_TIMER`, `ADD_ENTRY`]);
  expect(app.sheet()).toEqual(there.sheet());
  expect(app.unsaved()).toBe(false);
});

it("leaves alone the timer that another device started meanwhile", async () => {
  const app = await open();
  there.mode = `offline`;
  await app.log.stop();
  const { stopTimer, startTimer } = Timesheet.actions;
  const then = `2026-12-29T09:30:00.000Z`;
  there.apply(there.ids.sheet, [
    stopTimer({ end: then }),
    startTimer({ id: `z`, start: then, ...details }),
  ]);
  there.mode = `up`;
  await app.unsent.flush();
  expect(there.sheet().running?.id).toBe(`z`);
  expect(app.sheet()).toEqual(there.sheet());
  expect(app.told).toHaveLength(1);
});

it("says in plain words what was refused when it was sent later", async () => {
  const app = await open();
  there.mode = `offline`;
  await app.log.add(details, { start: STOPPED, end: START });
  there.mode = `up`;
  await app.unsent.flush();
  expect(app.told).toEqual([`The end has to be after the start.`]);
  expect(app.unsaved()).toBe(false);
});

/** The next write is answered with an error. */
const answerOnce = (status: number, message: string) =>
  vi.mocked(there.source.execute).mockRejectedValueOnce(
    Object.assign(new Error(`${message}: and much more`), {
      response: { status, errors: [{ message }] },
    }),
  );

it("takes back what the server refuses, says why, and goes on", async () => {
  const app = await open();
  answerOnce(200, `Forbidden`);
  vi.spyOn(console, `error`).mockImplementation(() => {});
  await expect(app.log.stop()).rejects.toThrow(
    `We couldn’t save your change. You don’t have access to it.`,
  );
  expect(app.sheet().running?.id).toBe(`x`);
  expect(app.unsaved()).toBe(false);
  expect(storage.length).toBe(0);
  await app.log.stop();
  expect(there.arrived()).toEqual([`STOP_TIMER`]);
});

it("keeps a change while the session has ended", async () => {
  const app = await open();
  answerOnce(401, `Not signed in`);
  await app.log.stop();
  expect(app.unsaved()).toBe(true);
  await app.unsent.flush();
  expect(there.arrived()).toEqual([`STOP_TIMER`]);
});

it("doesn’t make the person wait for a server that hangs", async () => {
  const app = await open();
  let answer: () => void = () => undefined;
  vi.mocked(there.source.execute).mockImplementationOnce(
    (id, actions) =>
      new Promise((resolve) => {
        answer = () => resolve(there.apply(id, actions));
      }),
  );
  let isDone = false;
  void app.log.stop().then(() => (isDone = true));
  await vi.advanceTimersByTimeAsync(SLOW_MS - 1);
  expect([isDone, app.unsaved()]).toEqual([false, false]);
  await vi.advanceTimersByTimeAsync(1);
  expect([isDone, app.unsaved()]).toEqual([true, true]);
  answer();
  await vi.advanceTimersByTimeAsync(0);
  expect(app.unsaved()).toBe(false);
  expect(there.arrived()).toEqual([`STOP_TIMER`]);
});

it("sends quick changes in their order", async () => {
  const app = await open();
  await Promise.all([
    app.log.changeRunning({ description: `text` }),
    app.log.stop(),
    app.log.add(details, { start: START, end: STOPPED }),
  ]);
  expect(there.arrived()).toEqual([`UPDATE_TIMER`, `STOP_TIMER`, `ADD_ENTRY`]);
  expect(app.sheet()).toEqual(there.sheet());
});

it("takes a double click on start for one", async () => {
  const app = await open();
  await app.log.stop();
  await Promise.all([app.log.start(details), app.log.start(details)]);
  expect(there.arrived()).toEqual([`STOP_TIMER`, `START_TIMER`]);
});

it("sends what two tabs know of once", async () => {
  const first = await open();
  const second = await open();
  there.mode = `offline`;
  // Through its own way: the calls of the app go to the tab that opened last.
  await first.unsent.keep(there.ids.sheet, [
    Timesheet.actions.stopTimer({ end: STOPPED }),
  ]);
  await second.unsent.flush();
  expect(second.sheet().running).toBeNull();
  there.mode = `up`;
  await Promise.all([first.unsent.flush(), second.unsent.flush()]);
  expect(there.arrived()).toEqual([`STOP_TIMER`]);
  for (const app of [first, second]) {
    expect(app.sheet().running).toBeNull();
    expect(app.unsaved()).toBe(false);
    expect(app.told).toEqual([]);
  }
});

it("shows a change to the workspace at once, and takes it back without an answer", async () => {
  const app = await open();
  const { setCurrency } = TimetrackingWorkspace.actions;
  const change = () =>
    app.drive.write(there.ids.workspace, [setCurrency({ currency: `EUR` })]);
  const before = app.currency();
  there.mode = `offline`;
  const failing = change();
  expect(app.currency()).toBe(`EUR`);
  await expect(failing).rejects.toThrow();
  expect(app.currency()).toBe(before);
  expect(storage.length).toBe(0);
  there.mode = `up`;
  await change();
  expect(app.currency()).toBe(`EUR`);
});

it("doesn’t freeze on many changes to a long sheet", () => {
  const entries = Array.from({ length: 10_000 }, (_, i) => ({
    ...details,
    id: `e${i}`,
    start: START,
    end: STOPPED,
  }));
  const held = { entries, running: null };
  const actions = entries
    .slice(0, 1_000)
    .map(({ id }) => Timesheet.actions.updateEntry({ id, tags: [`new`] }));
  const from = performance.now();
  expect(catchUp(held, note(held, actions)).actions).toHaveLength(1_000);
  // One by one through the document model it takes some twenty seconds.
  expect(performance.now() - from).toBeLessThan(2_000);
});
