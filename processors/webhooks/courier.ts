/**
 * Makes messages of what was gathered and sends them. What waits lies in the
 * tables, so a restart loses nothing and sends nothing twice; several servers on
 * one database each take what another hasn't.
 */
import { randomUUID } from "node:crypto";
import type { WorkspaceState } from "../../document-models/timetracking-workspace/index.js";
import {
  CLAIM_MS,
  LOOK_MS,
  RETRY_MS,
  TOO_LATE_MS,
  webhookKey,
} from "./config.js";
import type { Doer } from "./doer.js";
import type { Happened } from "./happened.js";
import { logWebhooks } from "./log.js";
import { bodyOf, headOf, type Telling } from "./message.js";
import { nameOf, newsOf } from "./news.js";
import { stillRuns, type MayOpen, type Places } from "./place.js";
import type { Find } from "./public-post.js";
import { openText, sealText } from "./seal.js";
import { deliver, type Outcome } from "./send.js";
import {
  addDelivery,
  claimDelivery,
  dueDeliveries,
  endTry,
  eventsIn,
  forgetOld,
  isOverLimit,
  takeNews,
  webhookById,
  webhooksOf,
  type Db,
  type DeliveryRow,
  type NewsRow,
  type WebhookRow,
} from "./store.js";

const HOUR_MS = 60 * 60_000;

export interface Host {
  db: Db;
  places: Places;
  mayOpen: MayOpen;
  now(): number;
  /** Places that whoever runs the server named, which may be private. */
  named(): ReadonlySet<string>;
  find?: Find;
}

/** Why a webhook sends nothing although nobody paused it. */
export type Stop = "MAKER_LEFT" | "ADDRESS_UNREADABLE";

export async function stopOf(
  { places, mayOpen }: Pick<Host, "places" | "mayOpen">,
  row: WebhookRow,
): Promise<Stop | null> {
  const space = await places.workspaceIn(row.drive_id);
  if (!space || !(await stillRuns(row.made_by, row.drive_id, space, mayOpen)))
    return "MAKER_LEFT";
  const key = webhookKey();
  return key && openText(row.address_sealed, key) !== undefined
    ? null
    : "ADDRESS_UNREADABLE";
}

export class Courier {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private wakesAt = Infinity;
  private stopped = false;
  private looking: Promise<void> | undefined;
  private again = false;
  private tidiedAt = 0;
  private position = 0;
  /** One after the other for each webhook, so that messages keep their order. */
  private readonly sending = new Map<string, Promise<void>>();

  constructor(private readonly host: Host) {}

  start(): void {
    this.wakeAt(this.host.now());
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  /** Looks at the latest then. */
  wakeAt(ms: number): void {
    if (this.stopped || ms >= this.wakesAt) return;
    clearTimeout(this.timer);
    this.wakesAt = ms;
    this.timer = setTimeout(
      () => {
        this.wakesAt = Infinity;
        void this.look();
      },
      Math.max(0, ms - this.host.now()),
    );
    this.timer.unref();
  }

  /** Does everything that is due, once; another call meanwhile makes it look again. */
  look(): Promise<void> {
    if (this.looking) {
      this.again = true;
      return this.looking;
    }
    this.looking = (async () => {
      do {
        this.again = false;
        for (const step of ["tidy", "tellLeftOut", "make", "send"] as const)
          await this[step]().catch((error: unknown) =>
            logWebhooks("look_failed", { step, error }),
          );
      } while (this.again && !this.stopped);
    })().finally(() => {
      this.looking = undefined;
      this.wakeAt(this.host.now() + LOOK_MS);
    });
    return this.looking;
  }

  private async tidy(): Promise<void> {
    const now = this.host.now();
    if (now - this.tidiedAt < HOUR_MS) return;
    this.tidiedAt = now;
    await forgetOld(this.host.db, now);
  }

  /* ---- from what happened to messages ---- */

  private async make(): Promise<void> {
    const { db, now } = this.host;
    const due = await db
      .selectFrom("news")
      .selectAll()
      .where("due_at", "<=", new Date(now()))
      .orderBy("first_at")
      .limit(500)
      .execute();
    for (const row of due)
      try {
        await this.makeOf(row);
      } catch (error) {
        logWebhooks("message_failed", { documentId: row.document_id, error });
        // Looked at again soon, until it is too old.
        await db
          .updateTable("news")
          .set({ due_at: new Date(now() + 10_000) })
          .where("id", "=", row.id)
          .where("version", "=", row.version)
          .execute();
      }
    const next = await db
      .selectFrom("news")
      .select("due_at")
      .orderBy("due_at")
      .limit(1)
      .executeTakeFirst();
    if (next) this.wakeAt(new Date(next.due_at).getTime());
  }

  private async makeOf(row: NewsRow): Promise<void> {
    const { db, places } = this.host;
    const now = this.host.now();
    const at = new Date(row.first_at);
    const space = await places.workspaceIn(row.drive_id);
    const happened = JSON.parse(row.happened) as Happened;
    const news =
      space && now - at.getTime() <= TOO_LATE_MS
        ? newsOf({
            ...{ at, driveId: row.drive_id, space, happened },
            sheet: await places.sheet(row.document_id),
            doer: JSON.parse(row.doer) as Doer,
          })
        : undefined;
    const listeners: WebhookRow[] = [];
    if (news)
      for (const webhook of await webhooksOf(db, row.drive_id)) {
        const wants =
          !webhook.paused &&
          new Date(webhook.active_since) <= at &&
          eventsIn(webhook).includes(news.event);
        if (wants && !(await stopOf(this.host, webhook)))
          listeners.push(webhook);
      }

    const messages = listeners.map((webhook) => ({
      webhook,
      delivery: this.deliveryOf(webhook, { is: "news", news: news! }),
    }));

    await db.transaction().execute(async (trx) => {
      if (!(await takeNews(trx, row))) return;
      for (const { webhook, delivery } of messages) {
        const current = await trx
          .selectFrom("webhooks")
          .select("left_out")
          .where("id", "=", webhook.id)
          .forUpdate()
          .executeTakeFirst();
        if (!current) continue;
        if (current.left_out > 0 || (await isOverLimit(trx, webhook.id, now)))
          await trx
            .updateTable("webhooks")
            .set({
              left_out: current.left_out + 1,
              ...(current.left_out === 0 && { left_out_at: new Date(now) }),
            })
            .where("id", "=", webhook.id)
            .execute();
        else await addDelivery(trx, delivery);
      }
    });
  }

  private deliveryOf(webhook: WebhookRow, told: Telling): DeliveryRow {
    const key = webhookKey();
    const address = key && openText(webhook.address_sealed, key);
    if (!address) throw new Error("The address can't be read.");
    const id = randomUUID();
    const now = new Date(this.host.now());
    const { form, host, app_url: appUrl } = webhook;
    const to = { form, host, appUrl, path: new URL(address).pathname };
    return {
      id,
      webhook_id: webhook.id,
      at: now,
      position: this.position++,
      ...headOf(told),
      result: "WAITING",
      status: null,
      reason: null,
      tries: 0,
      next_at: now,
      body_sealed: sealText(bodyOf(told, id, to), key),
    };
  }

  /** One line for all that was over the limit, once there is room again. */
  private async tellLeftOut(): Promise<void> {
    const { db, places } = this.host;
    const now = this.host.now();
    const rows = await db
      .selectFrom("webhooks")
      .selectAll()
      .where("left_out", ">", 0)
      .execute();
    for (const webhook of rows) {
      const since = new Date(webhook.left_out_at ?? now).getTime();
      if (now < since + 60_000) {
        this.wakeAt(since + 60_000);
        continue;
      }
      const space = await places.workspaceIn(webhook.drive_id);
      const isTold = !webhook.paused && !(await stopOf(this.host, webhook));
      await db.transaction().execute(async (trx) => {
        const cleared = await trx
          .updateTable("webhooks")
          .set({ left_out: 0, left_out_at: null })
          .where("id", "=", webhook.id)
          .where("left_out", "=", webhook.left_out)
          .returning("id")
          .executeTakeFirst();
        if (!cleared || !isTold || !space) return;
        await addDelivery(
          trx,
          this.deliveryOf(webhook, {
            is: "left_out",
            count: webhook.left_out,
            at: new Date(now).toISOString(),
            space: { id: webhook.drive_id, name: space.name },
          }),
        );
      });
    }
  }

  /* ---- sending ---- */

  private async send(): Promise<void> {
    const due = await dueDeliveries(this.host.db, this.host.now());
    for (const [id, rows] of Map.groupBy(due, (row) => row.webhook_id)) {
      if (this.sending.has(id)) continue;
      const run = (async () => {
        for (const row of rows) if (!this.stopped) await this.tryOnce(row);
      })()
        .catch((error: unknown) =>
          logWebhooks("send_failed", { webhookId: id, error }),
        )
        .finally(() => {
          this.sending.delete(id);
          // What was added behind these, or is due again.
          this.wakeAt(this.host.now() + 1_000);
        });
      this.sending.set(id, run);
    }
  }

  private async tryOnce(row: DeliveryRow): Promise<void> {
    const { db, now } = this.host;
    const claimed = await claimDelivery(db, row, now() + CLAIM_MS);
    if (claimed) await this.finish(claimed);
  }

  /** Sends what this server has claimed, and notes how it went. */
  private async finish(claimed: DeliveryRow): Promise<void> {
    const { db, now } = this.host;
    const outcome = await this.outcomeOf(claimed);
    if (outcome.is === "sent") {
      const { status } = outcome;
      const sent = { result: "SENT", reason: null, next_at: null } as const;
      return endTry(db, claimed, { ...sent, status });
    }
    const { status, reason } = outcome;
    const wait = RETRY_MS[claimed.tries - 1];
    const next = now() + (wait ?? 0);
    const isLast =
      outcome.is === "refused" ||
      claimed.event === "test" ||
      wait === undefined ||
      next > new Date(claimed.at).getTime() + TOO_LATE_MS;
    await endTry(db, claimed, {
      result: isLast ? "FAILED" : "WAITING",
      status,
      reason,
      next_at: isLast ? null : new Date(next),
    });
    if (!isLast) this.wakeAt(next);
  }

  /** Whether it may still go is asked at each try: roles and settings change meanwhile. */
  private async outcomeOf(row: DeliveryRow): Promise<Outcome> {
    const { db, find, named, now } = this.host;
    const refused = (reason: string) =>
      ({ is: "refused", status: null, reason }) as const;
    if (now() - new Date(row.at).getTime() > TOO_LATE_MS)
      return refused("The server was away for too long.");
    const webhook = await webhookById(db, row.webhook_id);
    if (!webhook) return refused("The webhook was removed.");
    if (webhook.paused && row.event !== "test")
      return refused("The webhook was paused.");
    if ((await stopOf(this.host, webhook)) === "MAKER_LEFT")
      return refused("Whoever made the webhook isn’t an admin any more.");
    const key = webhookKey();
    const opened = (sealed: string | null) =>
      sealed === null ? null : key && openText(sealed, key);
    const address = opened(webhook.address_sealed);
    const body = opened(row.body_sealed);
    const secret = opened(webhook.secret_sealed);
    if (!address || !body || secret === undefined)
      return refused("The server’s key changed. Enter the address again.");
    return deliver(
      { address, secret },
      { id: row.id, event: row.event, body },
      { named: named(), find },
    );
  }

  /**
   * Sends a test at once, and says how it went. `by` is the address of whoever
   * asks for it.
   */
  async test(webhook: WebhookRow, by: string, space: WorkspaceState) {
    const { db, now } = this.host;
    const row: DeliveryRow = {
      ...this.deliveryOf(webhook, {
        is: "test",
        by: nameOf(by, space),
        at: new Date(now()).toISOString(),
        space: { id: webhook.drive_id, name: space.name },
      }),
      // Claimed from the start, or a look at what is due could take it first.
      tries: 1,
      next_at: new Date(now() + CLAIM_MS),
    };
    await addDelivery(db, row);
    await this.finish(row);
    return db
      .selectFrom("deliveries")
      .selectAll()
      .where("id", "=", row.id)
      .executeTakeFirstOrThrow();
  }
}
