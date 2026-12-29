/** The webhooks' own tables, which only this folder reads and writes. */
import type { Kysely, Selectable } from "kysely";
import { A_MINUTE, LONGEST_MS, MAX_DELIVERIES, QUIET_MS } from "./config.js";
import type { Doer } from "./doer.js";
import { together, type Happened } from "./happened.js";
import type {
  DB,
  DeliveriesTable,
  DeliveryResult,
  NewsTable,
  WebhookEvent,
  WebhooksTable,
} from "./schema.js";

export type Db = Kysely<DB>;
export type WebhookRow = Selectable<WebhooksTable>;
export type DeliveryRow = Selectable<DeliveriesTable>;
export type NewsRow = Selectable<NewsTable>;

const KEEP_DELIVERIES_MS = 30 * 24 * 60 * 60_000;

export const eventsIn = (row: Pick<WebhookRow, "events">) =>
  JSON.parse(row.events) as WebhookEvent[];

/* ---- webhooks ---- */

/** A space's webhooks, the oldest first. */
export const webhooksOf = (db: Db, driveId: string) =>
  db
    .selectFrom("webhooks")
    .selectAll()
    .where("drive_id", "=", driveId)
    .orderBy("created_at")
    .orderBy("id")
    .execute();

export const webhookById = (db: Db, id: string) =>
  db.selectFrom("webhooks").selectAll().where("id", "=", id).executeTakeFirst();

export async function removeWebhook(db: Db, id: string): Promise<void> {
  await db.deleteFrom("deliveries").where("webhook_id", "=", id).execute();
  await db.deleteFrom("webhooks").where("id", "=", id).execute();
}

/** Whether anybody would hear of what happens in a space. */
export async function isWatched(db: Db, driveId: string): Promise<boolean> {
  const row = await db
    .selectFrom("webhooks")
    .select("id")
    .where("drive_id", "=", driveId)
    .where("paused", "=", false)
    .limit(1)
    .executeTakeFirst();
  return row !== undefined;
}

/* ---- what is gathered ---- */

/** Adds to what just happened to the same thing, or begins with it; gives when it is due. */
export async function gather(
  trx: Db,
  row: {
    id: string;
    documentId: string;
    driveId: string;
    doer: Doer;
    happened: Happened;
  },
  now: number,
): Promise<number> {
  const held = await trx
    .selectFrom("news")
    .selectAll()
    .where("id", "=", row.id)
    .forUpdate()
    .executeTakeFirst();
  const first = held ? new Date(held.first_at).getTime() : now;
  const due = Math.min(now + QUIET_MS, first + LONGEST_MS);
  const next = {
    doer: JSON.stringify(row.doer),
    happened: JSON.stringify(
      held
        ? together(JSON.parse(held.happened) as Happened, row.happened)
        : row.happened,
    ),
    due_at: new Date(due),
  };
  if (held)
    await trx
      .updateTable("news")
      .set({ ...next, version: held.version + 1 })
      .where("id", "=", row.id)
      .execute();
  else
    await trx
      .insertInto("news")
      .values({
        id: row.id,
        document_id: row.documentId,
        drive_id: row.driveId,
        first_at: new Date(first),
        version: 1,
        ...next,
      })
      .execute();
  return due;
}

/** False when it changed or was taken since it was read: whoever has it now goes on. */
export async function takeNews(db: Db, { id, version }: NewsRow) {
  const taken = await db
    .deleteFrom("news")
    .where("id", "=", id)
    .where("version", "=", version)
    .returning("id")
    .executeTakeFirst();
  return taken !== undefined;
}

/* ---- deliveries ---- */

/** How many messages of a webhook were made in the last minute. */
export async function madeInAMinute(
  db: Db,
  webhookId: string,
  now: number,
  event?: string,
): Promise<number> {
  let query = db
    .selectFrom("deliveries")
    .select((eb) => eb.fn.countAll<string>().as("count"))
    .where("webhook_id", "=", webhookId)
    .where("at", ">", new Date(now - 60_000));
  if (event) query = query.where("event", "=", event);
  return Number((await query.executeTakeFirstOrThrow()).count);
}

export const isOverLimit = async (db: Db, webhookId: string, now: number) =>
  (await madeInAMinute(db, webhookId, now)) >= A_MINUTE;

/** Writes a delivery down, and lets go of the oldest that are over. */
export async function addDelivery(db: Db, row: DeliveryRow): Promise<void> {
  await db.insertInto("deliveries").values(row).execute();
  await noteLast(db, row, row.result);
  const newest = await deliveriesOf(db, row.webhook_id);
  if (newest.length < MAX_DELIVERIES) return;
  await db
    .deleteFrom("deliveries")
    .where("webhook_id", "=", row.webhook_id)
    .where("result", "!=", "WAITING")
    .where(
      "id",
      "not in",
      newest.map((one) => one.id),
    )
    .execute();
}

const noteLast = (
  db: Db,
  { webhook_id, at }: DeliveryRow,
  result: DeliveryResult,
) =>
  db
    .updateTable("webhooks")
    .set({ last_at: at, last_result: result })
    .where("id", "=", webhook_id)
    .where((eb) => eb.or([eb("last_at", "is", null), eb("last_at", "<=", at)]))
    .execute();

/** The last ones, the newest first. */
export const deliveriesOf = (db: Db, webhookId: string) =>
  db
    .selectFrom("deliveries")
    .selectAll()
    .where("webhook_id", "=", webhookId)
    .orderBy("at", "desc")
    .orderBy("position", "desc")
    .limit(MAX_DELIVERIES)
    .execute();

/** Those that are due, in the order they were made. */
export const dueDeliveries = (db: Db, now: number) =>
  db
    .selectFrom("deliveries")
    .selectAll()
    .where("result", "=", "WAITING")
    .where("next_at", "<=", new Date(now))
    .orderBy("at")
    .orderBy("position")
    .limit(200)
    .execute();

/**
 * Takes one that is due for one more try; undefined when another server was
 * faster. Should this one stop in the middle, it is due again after `until`.
 */
export const claimDelivery = (db: Db, row: DeliveryRow, until: number) =>
  db
    .updateTable("deliveries")
    .set({ tries: row.tries + 1, next_at: new Date(until) })
    .where("id", "=", row.id)
    .where("result", "=", "WAITING")
    .where("tries", "=", row.tries)
    .returningAll()
    .executeTakeFirst();

/** What a try came to. What was sent isn't kept once it is over. */
export async function endTry(
  db: Db,
  row: DeliveryRow,
  change: Pick<DeliveryRow, "result" | "status" | "reason" | "next_at">,
): Promise<void> {
  const changed = await db
    .updateTable("deliveries")
    .set({
      ...change,
      ...(change.result !== "WAITING" && { body_sealed: null }),
    })
    .where("id", "=", row.id)
    .where("result", "=", "WAITING")
    .returning("id")
    .executeTakeFirst();
  if (changed) await noteLast(db, row, change.result);
}

export const forgetOld = (db: Db, now: number) =>
  db
    .deleteFrom("deliveries")
    .where("at", "<", new Date(now - KEEP_DELIVERIES_MS))
    .execute();
