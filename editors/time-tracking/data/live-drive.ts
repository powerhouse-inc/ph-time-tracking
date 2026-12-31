/**
 * A drive's live copy, read from and written to the server that keeps it.
 *
 * The app keeps this (as Power BD does) instead of reading Connect's synced copy: that copy
 * starts empty on a member's first visit, and writes made through it leave as
 * batches the server refuses from anyone who is not its admin. Pure: the
 * server is a port, so the rules here are tested without a network.
 */
import type { Action, PHDocument } from "document-model";
import { Refused } from "./access.js";
import { asNode, type NodeLike } from "./node.js";

/** How far each scope of a document has come. */
export type Revisions = Readonly<Record<string, number | undefined>>;

/** What the live copy needs from the drive's server. */
export interface DriveSource {
  /** The drive document itself. */
  getDrive: () => Promise<PHDocument>;
  /** These records; one the server refuses or no longer has is left out. Throws when it doesn't answer. */
  getMany: (ids: readonly string[]) => Promise<readonly PHDocument[]>;
  /** How far these documents have come there; one the server refuses or no longer has is left out. */
  revisions: (
    ids: readonly string[],
  ) => Promise<ReadonlyMap<string, Revisions>>;
  /** Applies actions to a document; returns it with the operations they appended. */
  execute: (id: string, actions: readonly Action[]) => Promise<PHDocument>;
}

export interface LiveDriveSnapshot {
  status: "loading" | "ready" | "failed";
  /** Why the last read failed; the data read before it stays. */
  error?: string;
  drive?: PHDocument;
  /** The tree; undefined until first read. */
  nodes?: readonly NodeLike[];
  /** The records, in the tree's order; undefined until first read. */
  documents?: readonly PHDocument[];
  byId: ReadonlyMap<string, PHDocument>;
  /** Whether changes of the person wait for the server to answer. */
  unsaved?: boolean;
}

/** A change the server announced, with the documents as they now are. */
export interface DriveChange {
  type: string;
  documents: readonly PHDocument[];
  parentId?: string | null;
}

/** Why the document did not apply some of `actions`, if it didn't. */
export function refusalOf(
  document: PHDocument,
  actions: readonly Action[],
): Error | undefined {
  const asked = new Set(actions.map((a) => a.id));
  for (const operations of Object.values(document.operations ?? {}))
    for (const { error, action } of operations ?? [])
      if (error && asked.has(action.id)) return new Refused(error);
  return undefined;
}

const sum = (revisions: Revisions = {}): number =>
  Object.values(revisions).reduce<number>((all, n) => all + (n ?? 0), 0);
/** How far a document has come: the sum of its scopes’ revisions. */
const progress = ({ header }: PHDocument) => sum(header.revision);

function treeOf(drive: PHDocument): NodeLike[] {
  const nodes = (drive.state as { global?: { nodes?: unknown } } | undefined)
    ?.global?.nodes;
  return Array.isArray(nodes)
    ? nodes.map(asNode).filter((n): n is NodeLike => n !== undefined)
    : [];
}

const fileIds = (nodes: readonly NodeLike[]) =>
  nodes.filter((n) => n.kind === "file").map((n) => n.id);
const say = (e: unknown) => {
  // The page only says that nothing new came.
  console.error("Couldn’t load the space:", e);
  return e instanceof Error ? e.message : String(e);
};

export function createLiveDrive(
  driveId: string,
  source: DriveSource,
  /** A record as the views get it: with what the person changed and the server hasn’t confirmed. */
  shown: (document: PHDocument) => PHDocument = (document) => document,
) {
  let snapshot: LiveDriveSnapshot = { status: "loading", byId: new Map() };
  const listeners = new Set<() => void>();
  let reading: Promise<void> | undefined;
  let again = false;

  const publish = (next: Partial<LiveDriveSnapshot>) => {
    snapshot = { ...snapshot, ...next };
    for (const listener of listeners) listener();
  };
  const ordered = (
    nodes: readonly NodeLike[],
    byId: ReadonlyMap<string, PHDocument>,
  ) =>
    fileIds(nodes).flatMap((id) => {
      const d = byId.get(id);
      return d ? [shown(d)] : [];
    });

  /** The held drive document, if it has come further than `drive`. */
  const newest = (drive: PHDocument) =>
    snapshot.drive && progress(drive) < progress(snapshot.drive)
      ? snapshot.drive
      : drive;

  /**
   * Takes a tree in; reads the records it lists that are not held, and the
   * `older` ones. Reading takes a while, so what a write or an event brought in
   * meanwhile is kept where it is newer.
   */
  async function takeTree(
    read: PHDocument,
    compared?: { older: readonly string[]; refused: readonly string[] },
  ) {
    if (!compared && newest(read) !== read) return;
    const { older = [], refused = [] } = compared ?? {};
    const before = snapshot.byId;
    const wanted = fileIds(treeOf(newest(read))).filter(
      (id) => older.includes(id) || (!before.has(id) && !refused.includes(id)),
    );
    const fetched = wanted.length > 0 ? await source.getMany(wanted) : [];
    const drive = newest(read);
    const nodes = treeOf(drive);
    const ids = fileIds(nodes);
    const listed = new Set(ids);
    const byId = new Map<string, PHDocument>();
    for (const id of ids) {
      const held = snapshot.byId.get(id);
      if (held) byId.set(id, held);
    }
    for (const d of fetched) {
      const { id } = d.header;
      if (!listed.has(id)) continue;
      const held = byId.get(id);
      const isBehind = older.includes(id) && held === before.get(id);
      if (!held || isBehind || progress(d) >= progress(held)) byId.set(id, d);
    }
    publish({
      status: "ready",
      error: undefined,
      drive,
      nodes,
      byId,
      documents: ordered(nodes, byId),
    });
  }

  /** Compares what is held with the server, and loads what differs; everything the first time. */
  async function readNewer(): Promise<void> {
    const { drive, nodes } = snapshot;
    if (!drive || !nodes)
      return takeTree(await source.getDrive(), { older: [], refused: [] });
    const ids = fileIds(nodes);
    const there = await source.revisions([driveId, ...ids]);
    const differs = (id: string, held: PHDocument | undefined) =>
      !held || sum(there.get(id)) !== progress(held);
    const older = ids.filter(
      (id) => there.has(id) && differs(id, snapshot.byId.get(id)),
    );
    const isNewTree = differs(driveId, snapshot.drive);
    if (!isNewTree && older.length === 0) {
      if (snapshot.error) publish({ error: undefined });
      return;
    }
    const refused = ids.filter((id) => !there.has(id));
    await takeTree(isNewTree ? await source.getDrive() : drive, {
      older,
      refused,
    });
  }

  /** The same, telling the views when it fails; one at a time, a call during one runs after it. */
  function refresh(): Promise<void> {
    if (reading) {
      again = true;
      return reading;
    }
    reading = readNewer()
      .catch((e: unknown) =>
        publish({ status: snapshot.nodes ? "ready" : "failed", error: say(e) }),
      )
      .finally(() => {
        reading = undefined;
        if (again) {
          again = false;
          void refresh();
        }
      });
    return reading;
  }

  /** Re-reads the tree only, and the records it lists that are not held yet. */
  async function syncTree(): Promise<void> {
    await takeTree(await source.getDrive());
  }

  /** Takes records in, newer than held; ignores documents not in this drive. */
  function takeRecords(documents: readonly PHDocument[]) {
    const nodes = snapshot.nodes;
    if (!nodes) return;
    const listed = new Set(fileIds(nodes));
    let byId: Map<string, PHDocument> | undefined;
    for (const d of documents) {
      const id = d.header.id;
      if (!listed.has(id)) continue;
      const held = snapshot.byId.get(id);
      if (held && progress(d) < progress(held)) continue;
      byId ??= new Map(snapshot.byId);
      byId.set(id, d);
    }
    if (byId) publish({ byId, documents: ordered(nodes, byId) });
  }

  /** Applies a change the server announced. */
  function change(event: DriveChange): Promise<void> {
    const tree = event.documents.find((d) => d.header.id === driveId);
    const records = event.documents.filter((d) => d.header.id !== driveId);
    if (event.type === "DELETED") {
      const gone = new Set(records.map((d) => d.header.id));
      const nodes = snapshot.nodes;
      if (nodes && records.some((d) => snapshot.byId.has(d.header.id))) {
        const byId = new Map(
          [...snapshot.byId].filter(([id]) => !gone.has(id)),
        );
        publish({ byId, documents: ordered(nodes, byId) });
      }
    } else takeRecords(records);
    if (tree)
      return takeTree(tree).catch((e: unknown) => publish({ error: say(e) }));
    if (event.parentId === driveId)
      return syncTree().catch((e: unknown) => publish({ error: say(e) }));
    return Promise.resolve();
  }

  /** Writes to a document on the server and takes the result in at once; throws when it refuses. */
  async function write(id: string, actions: readonly Action[]) {
    const document = await source.execute(id, actions);
    if (id === driveId) await takeTree(document);
    else takeRecords([document]);
    const refusal = refusalOf(document, actions);
    if (refusal) throw refusal;
  }

  return {
    readNewer,
    refresh,
    syncTree,
    change,
    write,
    /** Takes in a record as the server answered with it. */
    take: (document: PHDocument) => takeRecords([document]),
    /** Shows the records anew after the person changed one. */
    show: (unsaved: boolean) => {
      const { nodes, byId } = snapshot;
      publish({ unsaved, documents: nodes && ordered(nodes, byId) });
    },
    /** Whether the copy has come as far as the server says a document has. */
    has: (id: string, revisions: Revisions) => {
      const held = id === driveId ? snapshot.drive : snapshot.byId.get(id);
      return !!held && progress(held) >= sum(revisions);
    },
    /** Whether a document belongs to this drive (the drive itself or one of its records). */
    holds: (id: string) =>
      id === driveId ||
      snapshot.byId.has(id) ||
      fileIds(snapshot.nodes ?? []).includes(id),
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type LiveDrive = ReturnType<typeof createLiveDrive>;
