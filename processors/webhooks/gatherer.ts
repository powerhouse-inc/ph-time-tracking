/**
 * Gathers what happens in spaces with webhooks. It only writes tables: the
 * courier makes messages of them and sends, so nothing here waits for another
 * service. One change that fails doesn't hold up the ones behind it.
 */
import { deletedDocumentId } from "@powerhousedao/shared/processors";
import type { OperationWithContext } from "document-model";
import {
  Timesheet,
  type TimesheetState,
} from "../../document-models/timesheet/index.js";
import {
  TimetrackingWorkspace,
  type WorkspaceState,
} from "../../document-models/timetracking-workspace/index.js";
import { OLD_MS } from "./config.js";
import { doerOf } from "./doer.js";
import {
  setupChange,
  type Happened,
  type KnownEntry,
  type Step,
} from "./happened.js";
import { logWebhooks } from "./log.js";
import type { Places } from "./place.js";
import { gather, isWatched, type Db } from "./store.js";

const SHEET = Timesheet.documentModel.global.id;
const SPACE = TimetrackingWorkspace.documentModel.global.id;
export const DOCUMENT_TYPES = [SHEET, SPACE];

/** What each kind of change to a timesheet is to the entry it is about. */
const STEPS: Record<string, Step | "deleted"> = {
  START_TIMER: "started",
  UPDATE_TIMER: "changed",
  STOP_TIMER: "stopped",
  DISCARD_TIMER: "discarded",
  ADD_ENTRY: "added",
  UPDATE_ENTRY: "changed",
  DELETE_ENTRY: "deleted",
};

/** All entries of a sheet, also the one whose timer runs. */
const entriesIn = ({ entries, running }: TimesheetState): KnownEntry[] => [
  ...entries,
  ...(running ? [{ ...running, end: null }] : []),
];

export class Gatherer {
  /** Told when gathered changes will be due. */
  onGathered: (due: number) => void = () => undefined;
  /** How far each document was read, to skip what another drive's processor brought. */
  private readonly heads = new Map<string, number>();

  constructor(
    private readonly db: Db,
    private readonly places: Pick<Places, "driveOf">,
    private readonly now: () => number,
  ) {}

  async onOperations(operations: OperationWithContext[]): Promise<void> {
    for (const entry of operations)
      try {
        await this.handle(entry);
      } catch (error) {
        const { documentId } = entry.context;
        logWebhooks("gather_failed", { documentId, error });
      }
  }

  private async handle(entry: OperationWithContext): Promise<void> {
    const { context, operation } = entry;
    const deleted = deletedDocumentId(entry);
    if (deleted !== undefined) return this.forget(deleted);
    if (context.scope !== "global" || !context.resultingState) return;
    const { documentId } = context;
    const { index } = operation;
    if (index <= (this.heads.get(documentId) ?? -1)) return;

    const driveId = await this.places.driveOf(documentId);
    // A sheet is made before it hangs in its drive; nothing is in it by then.
    if (!driveId || !(await isWatched(this.db, driveId))) return;
    const state = (JSON.parse(context.resultingState) as { global: unknown })
      .global;
    const due = await this.db.transaction().execute(async (trx) => {
      const before = await this.advance(trx, documentId, index);
      if (before === "BEHIND") return undefined;
      const news =
        context.documentType === SHEET
          ? await sheetNews(trx, entry, state as TimesheetState, before)
          : await setupNews(trx, entry, state as WorkspaceState);
      const isOld = this.now() - Date.parse(operation.timestampUtcMs) > OLD_MS;
      if (!news || isOld) return undefined;
      const { happened } = news;
      const doer = doerOf(entry);
      // What two people do to one thing is news of each.
      const id = [
        ...[documentId, news.about],
        ...[doer.address ?? "", doer.through ?? ""],
      ].join(":");
      return gather(
        trx,
        { id, documentId, driveId, doer, happened },
        this.now(),
      );
    });
    this.heads.set(documentId, index);
    if (due !== undefined) this.onGathered(due);
  }

  /**
   * Counts a change as read. Every drive's processor brings it, and another
   * server may do so at the same moment: whoever moves the row on has it.
   */
  private async advance(
    trx: Db,
    documentId: string,
    index: number,
  ): Promise<"FIRST" | "NEXT" | "BEHIND"> {
    const added = await trx
      .insertInto("heads")
      .values({ document_id: documentId, head_index: index })
      .onConflict((oc) => oc.column("document_id").doNothing())
      .returning("document_id")
      .executeTakeFirst();
    if (added) return "FIRST";
    const held = await trx
      .selectFrom("heads")
      .select("head_index")
      .where("document_id", "=", documentId)
      .forUpdate()
      .executeTakeFirstOrThrow();
    if (index <= held.head_index) return "BEHIND";
    await trx
      .updateTable("heads")
      .set({ head_index: index })
      .where("document_id", "=", documentId)
      .execute();
    // Changes in between were made while nobody listened.
    return index === held.head_index + 1 ? "NEXT" : "FIRST";
  }

  private async forget(documentId: string): Promise<void> {
    this.heads.delete(documentId);
    for (const table of ["heads", "entries", "news"] as const)
      await this.db
        .deleteFrom(table)
        .where("document_id", "=", documentId)
        .execute();
    // A drive that is gone takes its webhooks along.
    const webhooks = this.db
      .selectFrom("webhooks")
      .select("id")
      .where("drive_id", "=", documentId);
    await this.db
      .deleteFrom("deliveries")
      .where("webhook_id", "in", webhooks)
      .execute();
    await this.db
      .deleteFrom("webhooks")
      .where("drive_id", "=", documentId)
      .execute();
  }
}

type News = { about: string; happened: Happened };

/** Which entry was changed and how, and what was known of it before. */
async function sheetNews(
  trx: Db,
  { context: { documentId }, operation }: OperationWithContext,
  state: TimesheetState,
  read: "FIRST" | "NEXT",
): Promise<News | null> {
  const now = new Map(entriesIn(state).map((one) => [one.id, one]));
  const idOf = (entryId: string) => `${documentId}:${entryId}`;
  const write = async (entries: Iterable<KnownEntry>) => {
    const rows = [...entries].map((one) => ({
      id: idOf(one.id),
      document_id: documentId,
      known: JSON.stringify(one),
    }));
    // A first snapshot can hold years of entries. Stay below the SQL parameter limit.
    for (let i = 0; i < rows.length; i += 1000)
      await trx
        .insertInto("entries")
        .values(rows.slice(i, i + 1000))
        .onConflict((oc) =>
          oc.column("id").doUpdateSet((eb) => ({
            known: eb.ref("excluded.known"),
          })),
        )
        .execute();
  };
  const known = async () => {
    const rows = await trx
      .selectFrom("entries")
      .select(["id", "known"])
      .where("document_id", "=", documentId)
      .execute();
    return rows.map((row) => JSON.parse(row.known) as KnownEntry);
  };

  const step = operation.error ? undefined : STEPS[operation.action.type];
  if (read === "FIRST") {
    // Nothing is known of how it was, but from now on it will be.
    await trx
      .deleteFrom("entries")
      .where("document_id", "=", documentId)
      .execute();
    await write(now.values());
  }
  const { type, input } = operation.action;
  if (!operation.error && type === "ADD_ENTRIES" && read === "NEXT") {
    const { entries } = input as { entries: { id: string }[] };
    await write(entries.flatMap(({ id }) => now.get(id) ?? []));
  }
  if (!operation.error && type === "DELETE_ENTRIES") {
    const ids = new Set((input as { ids: string[] }).ids);
    if (ids.size === 0) return null;
    await trx
      .deleteFrom("entries")
      .where("id", "in", Array.from(ids, idOf))
      .execute();
    // A pending edit would otherwise be reported as a deletion at delivery.
    const pending = await trx
      .selectFrom("news")
      .select(["id", "happened"])
      .where("document_id", "=", documentId)
      .execute();
    const cancel = pending.filter(({ happened }) => {
      const event = JSON.parse(happened) as Happened;
      return event.kind === "ENTRY" && ids.has(event.entryId);
    });
    if (cancel.length)
      await trx
        .deleteFrom("news")
        .where(
          "id",
          "in",
          cancel.map((row) => row.id),
        )
        .execute();
  }
  if (!step) return null;
  const { id } = operation.action.input as { id?: string };
  const running = (one: KnownEntry) => one.end === null;
  const entryId =
    id ??
    (read === "FIRST"
      ? (state.running?.id ?? state.entries.at(-1)?.id)
      : (await known()).find(running)?.id);
  if (!entryId) return null;
  const held =
    read === "FIRST"
      ? undefined
      : await trx
          .selectFrom("entries")
          .select("known")
          .where("id", "=", idOf(entryId))
          .executeTakeFirst();
  const after = now.get(entryId);
  if (after) await write([after]);
  else
    await trx.deleteFrom("entries").where("id", "=", idOf(entryId)).execute();
  const before = held ? (JSON.parse(held.known) as KnownEntry) : null;
  return {
    about: entryId,
    happened: { kind: "ENTRY", entryId, steps: [step], before },
  };
}

async function setupNews(
  trx: Db,
  { context: { documentId }, operation }: OperationWithContext,
  workspace: WorkspaceState,
): Promise<News | null> {
  const { action, error } = operation;
  if (error) return null;
  const news = setupChange(action, workspace);
  const { id, status } = action.input as { id?: string; status?: string };
  if (!news || !id || action.type !== "UPDATE_MEMBER" || status !== "ACTIVE")
    return news;
  // The app adds somebody as invited and makes them active at once: nobody
  // came back.
  const pending = await trx
    .selectFrom("news")
    .select(["id", "happened"])
    .where("document_id", "=", documentId)
    .execute();
  const isNew = pending.some((row) => {
    const event = JSON.parse(row.happened) as Happened;
    return (
      row.id.startsWith(`${documentId}:${id}:`) &&
      event.kind === "SETUP" &&
      event.did.startsWith("added")
    );
  });
  return isNew ? null : news;
}
