/**
 * What a person changed that the server hasn’t confirmed yet.
 *
 * It shows at once. Changes to hours are kept until the server answers, in this
 * browser too, so that neither a tunnel nor a reload loses the moment a timer
 * was stopped; they go out in their order, each once. Other changes are only
 * shown early: without an answer they are taken back, and the caller says so.
 */
import type { Action, PHDocument } from "document-model";
import { Timesheet } from "document-models/timesheet";
import { TimetrackingWorkspace } from "document-models/timetracking-workspace";
import { catchUp, note, type Change } from "../lib/catch-up.js";
import { reasonOf, wasRefused } from "./access.js";
import { refusalOf, type DriveSource, type LiveDrive } from "./live-drive.js";

/** Without an answer for this long, the person is told that it isn’t saved yet. */
export const SLOW_MS = 4_000;
const MISSED =
  "Your time was changed on another device meanwhile. Please check it.";
const UNREAD = "The timesheet can’t be read.";

interface Item {
  key: string;
  sheetId: string;
  changes: Change[];
  /** Sent before, or by an earlier visit: it may have arrived. */
  tried: boolean;
  /** Whether it is in the browser’s storage: gone from there, another tab sent it. */
  stored: boolean;
  /** Whoever waited for it was told that it is kept. */
  late: boolean;
  settle: (refusal?: Error) => void;
}

type Alone = (name: string, work: () => Promise<void>) => Promise<void>;
/** One tab at a time sends what is kept, or two would send it twice. */
const inOneTab: Alone = async (name, work) => {
  const { locks } = navigator as { locks?: LockManager };
  await (locks ? locks.request(name, work) : work());
};

/** Undefined where the browser keeps nothing: changes are kept in the page alone. */
function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

let count = 0;
/** Sorts by the time it was made. */
const newKey = (name: string) =>
  `${name}\n${Date.now()}.${String(count++).padStart(6, "0")}.${crypto.randomUUID()}`;

export function createUnsent(
  /** Of this server, drive and person: what one keeps is never sent as another. */
  name: string,
  live: Pick<LiveDrive, "getSnapshot" | "take" | "show">,
  source: Pick<DriveSource, "getMany" | "execute">,
  /** Tells the person what became of a change nobody waits for any more. */
  tell: (message: string) => void,
  storage: Storage | undefined = browserStorage(),
  alone: Alone = inOneTab,
) {
  let items: Item[] = [];
  let early: { id: string; actions: readonly Action[] }[] = [];
  let looks = new WeakMap<PHDocument, PHDocument>();
  let sending: Promise<void> | undefined;

  const show = () => {
    looks = new WeakMap();
    live.show(items.some((item) => item.late));
  };
  const store = (item: Item) => {
    try {
      const { sheetId, changes } = item;
      storage?.setItem(item.key, JSON.stringify({ sheetId, changes }));
      item.stored = !!storage;
    } catch {
      // Full: it is kept in the page alone.
    }
  };
  const forget = (gone: readonly Item[]) => {
    items = items.filter((item) => !gone.includes(item));
    for (const { key, stored } of gone) if (stored) storage?.removeItem(key);
  };

  /** Takes in what an earlier visit or another tab left. */
  const adopt = () => {
    const known = new Set(items.map(({ key }) => key));
    const found: Item[] = [];
    for (let i = 0; i < (storage?.length ?? 0); i++) {
      const key = storage!.key(i)!;
      if (!key.startsWith(`${name}\n`) || known.has(key)) continue;
      const { sheetId, changes } = JSON.parse(storage!.getItem(key)!) as Item;
      const settle = (refusal?: Error) => refusal && tell(reasonOf(refusal));
      const state = { tried: true, stored: true, late: false };
      found.push({ key, sheetId, changes, settle, ...state });
    }
    if (found.length === 0) return;
    items = [...items, ...found].sort((a, b) => (a.key < b.key ? -1 : 1));
    show();
  };

  /** The sheet as the server has it now. */
  const readSheet = async (id: string) => {
    const [document] = await source.getMany([id]);
    if (!document || !Timesheet.utils.isDocumentOfType(document))
      throw new Error(UNREAD);
    live.take(document);
    return document.state.global;
  };

  const dropSentElsewhere = async () => {
    const sent = items.filter(
      ({ key, stored }) => stored && storage?.getItem(key) === null,
    );
    if (sent.length === 0) return;
    // First what they led to, or they would vanish for a moment.
    for (const id of new Set(sent.map(({ sheetId }) => sheetId)))
      await readSheet(id);
    forget(sent);
    show();
    for (const { settle } of sent) settle();
  };

  const sendTogether = async (id: string, batch: readonly Item[]) => {
    const changes = batch.flatMap((item) => item.changes);
    const again = batch.some(({ tried }) => tried);
    const due = again ? catchUp(await readSheet(id), changes) : undefined;
    const actions = due?.actions ?? changes.map(({ action }) => action);
    for (const item of batch) item.tried = true;
    const document =
      actions.length > 0 ? await source.execute(id, actions) : undefined;
    forget(batch);
    if (document) live.take(document);
    show();
    const refusalFor = (asked: readonly Action[]) =>
      document && refusalOf(document, asked);
    if (due) {
      const refusal = refusalFor(actions);
      if (refusal) tell(reasonOf(refusal));
      else if (due.missed) tell(MISSED);
    }
    for (const item of batch)
      item.settle(
        due ? undefined : refusalFor(item.changes.map(({ action }) => action)),
      );
  };

  /** Without an answer, all of it waits for the next try. */
  const wait = () => {
    for (const item of items) {
      item.late = true;
      item.tried = true;
      item.settle();
    }
    show();
  };

  const send = async () => {
    adopt();
    await dropSentElsewhere();
    while (items.length > 0) {
      const { sheetId } = items[0]!;
      const other = items.findIndex((item) => item.sheetId !== sheetId);
      const batch = other < 0 ? items : items.slice(0, other);
      try {
        await sendTogether(sheetId, batch);
      } catch (error) {
        if (!wasRefused(error)) throw error;
        forget(batch);
        show();
        for (const { settle } of batch) settle(error);
      }
    }
  };

  /** Sends what waits, in its order. Without an answer it goes on waiting. */
  const flush = (): Promise<void> =>
    (sending ??= alone(name, send)
      .catch(wait)
      .finally(() => {
        sending = undefined;
        // Made while the last ones were on their way.
        if (items.some(({ tried }) => !tried)) void flush();
      }));

  /**
   * Changes a timesheet. Resolves once that is saved, or kept because the
   * server doesn’t answer; rejects when the server refuses it.
   */
  const keep = (sheetId: string, actions: readonly Action[]) =>
    new Promise<void>((resolve, reject) => {
      const shown = live
        .getSnapshot()
        .documents?.find(({ header }) => header.id === sheetId);
      const held =
        shown && Timesheet.utils.isDocumentOfType(shown)
          ? shown.state.global
          : { entries: [], running: null };
      const item: Item = {
        key: newKey(name),
        sheetId,
        changes: note(held, actions),
        tried: false,
        stored: false,
        late: false,
        settle: (refusal) => {
          clearTimeout(slow);
          if (!refusal) resolve();
          else if (item.late) tell(reasonOf(refusal));
          else reject(refusal);
        },
      };
      const slow = setTimeout(() => {
        item.late = true;
        show();
        resolve();
      }, SLOW_MS);
      items = [...items, item];
      store(item);
      show();
      void flush();
    });

  /** Shows a change to the workspace while `work` sends it. */
  const during = async (
    id: string,
    actions: readonly Action[],
    work: () => Promise<void>,
  ) => {
    const one = { id, actions };
    early = [...early, one];
    show();
    try {
      await work();
    } finally {
      early = early.filter((other) => other !== one);
      show();
    }
  };

  const look = (document: PHDocument): PHDocument => {
    const { id } = document.header;
    if (Timesheet.utils.isDocumentOfType(document)) {
      const own = items.filter(({ sheetId }) => sheetId === id);
      if (own.length === 0) return document;
      const { global } = document.state;
      const { sheet } = catchUp(
        global,
        own.flatMap(({ changes }) => changes),
      );
      const state = { ...document.state, global: { ...global, ...sheet } };
      return { ...document, state } as PHDocument;
    }
    if (!TimetrackingWorkspace.utils.isDocumentOfType(document))
      return document;
    let next = document;
    for (const { actions } of early.filter((one) => one.id === id))
      for (const action of actions)
        next = TimetrackingWorkspace.reducer(
          next,
          action as Parameters<typeof TimetrackingWorkspace.reducer>[1],
        );
    return next;
  };

  return {
    flush,
    keep,
    during,
    /** A document as the person changed it; the same one until something changes. */
    shown(document: PHDocument): PHDocument {
      const known = looks.get(document);
      if (known) return known;
      const now = look(document);
      looks.set(document, now);
      return now;
    },
  };
}
export type Unsent = ReturnType<typeof createUnsent>;
