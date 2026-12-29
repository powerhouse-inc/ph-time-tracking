/**
 * What the time-tracking subgraph shows and changes of the webhooks. It has
 * checked by then that the caller runs the space. No function gives an address
 * or a secret away.
 */
import { randomUUID } from "node:crypto";
import { GraphQLError } from "graphql";
import type { WorkspaceState } from "../../document-models/timetracking-workspace/index.js";
import {
  MAX_NAME,
  MAX_WEBHOOKS,
  TESTS_A_MINUTE,
  webhookKey,
} from "./config.js";
import { Courier, stopOf, type Host, type Stop } from "./courier.js";
import { plainAddress } from "./message.js";
import { checkReach, NotAllowed } from "./public-post.js";
import { EVENTS, type WebhookEvent, type WebhookForm } from "./schema.js";
import { sealText } from "./seal.js";
import {
  deliveriesOf,
  eventsIn,
  madeInAMinute,
  removeWebhook as remove,
  webhooksOf,
  type WebhookRow,
} from "./store.js";

/** What is wrong with what was asked, in a sentence for people. */
const refused = (code: string, message: string) =>
  new GraphQLError(message, { extensions: { code } });

/** Left out, a field stays as it is; a new webhook needs a name and an address. */
export interface WebhookInput {
  name?: string | null;
  address?: string | null;
  /** Empty takes it away. */
  secret?: string | null;
  form?: WebhookForm | null;
  events?: readonly WebhookEvent[] | null;
  appUrl?: string | null;
}

/** Who asks, about which space. */
export interface Asker {
  driveId: string;
  /** In lower case. */
  caller: string;
}

type Service = Host & { courier: Courier };
let service: Service | undefined;

/** Called with what the processor opened; one that ran before stops. */
export function startWebhooks(host: Host): Courier {
  service?.courier.stop();
  const courier = new Courier(host);
  service = { ...host, courier };
  courier.start();
  return courier;
}

function running(): Service {
  if (!service)
    throw refused("NOT_READY", "The webhooks haven’t started yet. Try again.");
  return service;
}

/* ---- reading ---- */

async function infoOf(row: WebhookRow) {
  return {
    id: row.id,
    name: row.name,
    host: row.host,
    form: row.form,
    events: eventsIn(row),
    hasSecret: row.secret_sealed !== null,
    paused: row.paused,
    stopped: await stopOf(running(), row),
    madeBy: row.made_by,
    lastAt: row.last_at && new Date(row.last_at).toISOString(),
    lastResult: row.last_result,
  };
}
export type WebhookInfo = Awaited<ReturnType<typeof infoOf>>;
export type { Stop };

/** Whether this server can keep an address safe at all. */
export const canKeepAddresses = (): boolean => webhookKey() !== undefined;

export const listWebhooks = async (driveId: string): Promise<WebhookInfo[]> =>
  Promise.all((await webhooksOf(running().db, driveId)).map(infoOf));

async function rowOf(driveId: string, id: string): Promise<WebhookRow> {
  const rows = await webhooksOf(running().db, driveId);
  const row = rows.find((one) => one.id === id);
  if (!row) throw refused("WEBHOOK_NOT_FOUND", "This webhook was removed.");
  return row;
}

type Delivery = Awaited<ReturnType<typeof deliveriesOf>>[number];
const deliveryInfo = ({ next_at: next, ...row }: Delivery) => ({
  id: row.id,
  at: new Date(row.at).toISOString(),
  event: row.event,
  about: row.about,
  result: row.result,
  status: row.status,
  reason: row.reason,
  tries: row.tries,
  nextAt:
    row.result === "WAITING" && next ? new Date(next).toISOString() : null,
});

export async function listDeliveries(driveId: string, id: string) {
  await rowOf(driveId, id);
  return (await deliveriesOf(running().db, id)).map(deliveryInfo);
}

/* ---- changing ---- */

function checkedName(given: string): string {
  const name = given.replace(/\s+/g, " ").trim();
  if (!name || name.length > MAX_NAME)
    throw refused("NAME_INVALID", `A name has 1 to ${MAX_NAME} characters.`);
  return name;
}

function keyToSeal(): Buffer {
  const key = webhookKey();
  if (key) return key;
  throw refused(
    "WEBHOOK_NO_KEY",
    "This server has no key to encrypt with. Whoever runs it has to set PH_WORKFLOWS_SECRETS_MASTER_KEY.",
  );
}

/** Sealed and with its host; what is refused is never repeated. */
async function checkedAddress(given: string) {
  const { named, find } = running();
  const text = given.trim();
  const bad = () =>
    refused(
      "WEBHOOK_ADDRESS_INVALID",
      "The address has to begin with https:// and be open to the internet.",
    );
  if (text.length > 2000 || !URL.canParse(text)) throw bad();
  const url = new URL(text);
  url.hash = "";
  plainAddress(url);
  try {
    await checkReach(url, named(), find);
  } catch (error) {
    if (error instanceof NotAllowed) throw bad();
    throw refused("WEBHOOK_ADDRESS_UNKNOWN", "The address can’t be found.");
  }
  return { address_sealed: sealText(url.href, keyToSeal()), host: url.host };
}

function checkedSecret(given: string): string | null {
  if (given === "") return null;
  if (given.length < 8 || given.length > 256)
    throw refused(
      "WEBHOOK_SECRET_INVALID",
      "A secret has 8 to 256 characters.",
    );
  return sealText(given, keyToSeal());
}

function checkedEvents(given: readonly WebhookEvent[]): string {
  const events = EVENTS.filter((one) => given.includes(one));
  if (events.length === 0)
    throw refused("EVENTS_EMPTY", "Pick at least one thing to tell about.");
  return JSON.stringify(events);
}

/** Only an address that a browser opens as a page goes into messages. */
const checkedAppUrl = (given: string): string | null =>
  given.length <= 500 && /^https?:\/\//i.test(given) && URL.canParse(given)
    ? given
    : null;

/** Only what is given; the same checks for a new webhook and one that is changed. */
async function changeFrom(input: WebhookInput, form: WebhookForm) {
  const { name, address, secret, events, appUrl } = input;
  return {
    form,
    ...(name != null && { name: checkedName(name) }),
    ...(events && { events: checkedEvents(events) }),
    // A chat can't check a signature.
    ...(form === "CHAT"
      ? { secret_sealed: null }
      : secret != null && { secret_sealed: checkedSecret(secret) }),
    ...(address != null && (await checkedAddress(address))),
    ...(appUrl != null && { app_url: checkedAppUrl(appUrl) }),
  };
}

export async function createWebhook(
  { driveId, caller }: Asker,
  input: WebhookInput,
): Promise<WebhookInfo> {
  const { db, now } = running();
  if ((await webhooksOf(db, driveId)).length >= MAX_WEBHOOKS)
    throw refused(
      "LIMIT_EXCEEDED",
      `A space has at most ${MAX_WEBHOOKS} webhooks.`,
    );
  const { name, address, ...rest } = input;
  const change = await changeFrom(
    { name: name ?? "", events: EVENTS, ...rest },
    input.form ?? "CHAT",
  );
  const at = new Date(now());
  const row = await db
    .insertInto("webhooks")
    .values({
      id: randomUUID(),
      drive_id: driveId,
      name: checkedName(name ?? ""),
      events: JSON.stringify(EVENTS),
      secret_sealed: null,
      app_url: null,
      paused: false,
      made_by: caller,
      created_at: at,
      active_since: at,
      last_at: null,
      last_result: null,
      left_out: 0,
      left_out_at: null,
      ...change,
      ...(await checkedAddress(address ?? "")),
    })
    .returningAll()
    .executeTakeFirstOrThrow();
  return infoOf(row);
}

/**
 * Changes a webhook, which from then on works for the caller. Without any field,
 * they only take it over.
 */
export async function updateWebhook(
  { driveId, caller }: Asker,
  id: string,
  input: WebhookInput,
): Promise<WebhookInfo> {
  const { db, now } = running();
  const row = await rowOf(driveId, id);
  const wasStopped = (await stopOf(running(), row)) !== null;
  const changed = await db
    .updateTable("webhooks")
    .set({
      ...(await changeFrom(input, input.form ?? row.form)),
      made_by: caller,
      // What happened while it stood still isn't told later.
      ...(wasStopped && { active_since: new Date(now()) }),
    })
    .where("id", "=", id)
    .returningAll()
    .executeTakeFirst();
  return infoOf(changed ?? row);
}

export async function pauseWebhook(
  driveId: string,
  id: string,
  paused: boolean,
): Promise<WebhookInfo> {
  const { db, now } = running();
  const row = await rowOf(driveId, id);
  if (row.paused !== paused)
    await db
      .updateTable("webhooks")
      .set({
        paused,
        left_out: 0,
        left_out_at: null,
        ...(!paused && { active_since: new Date(now()) }),
      })
      .where("id", "=", id)
      .execute();
  return infoOf({ ...row, paused });
}

export async function testWebhook(
  driveId: string,
  id: string,
  by: string,
  space: WorkspaceState,
) {
  const { db, courier, now } = running();
  const row = await rowOf(driveId, id);
  if ((await madeInAMinute(db, id, now(), "test")) >= TESTS_A_MINUTE)
    throw refused("RATE_LIMITED", "Too many tests. Try again in a minute.");
  if ((await stopOf(running(), row)) === "ADDRESS_UNREADABLE")
    throw refused(
      "ADDRESS_UNREADABLE",
      "The server’s key changed. Enter the address again.",
    );
  return deliveryInfo(await courier.test(row, by, space));
}

export async function removeWebhook(
  driveId: string,
  id: string,
): Promise<boolean> {
  await rowOf(driveId, id);
  await remove(running().db, id);
  return true;
}
