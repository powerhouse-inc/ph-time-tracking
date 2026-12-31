/** The space's webhooks, as its server keeps them. */
import { ask } from "../data/access-api.js";
import { inWords } from "../data/access.js";
import { ChangeRefused } from "./api.js";

export const EVENTS = [
  ["TIMER_STARTED", "A timer starts"],
  ["TIMER_STOPPED", "A timer stops"],
  ["ENTRY_ADDED", "Time is added by hand"],
  ["ENTRY_CHANGED", "An entry changes"],
  ["ENTRY_DELETED", "An entry is deleted"],
  ["SETUP_CHANGED", "Projects, clients, the team or settings change"],
] as const;
export type WebhookEvent = (typeof EVENTS)[number][0];
export type WebhookForm = "CHAT" | "JSON";

export interface Webhook {
  id: string;
  name: string;
  /** All that anybody gets to see of the address. */
  host: string;
  form: WebhookForm;
  events: WebhookEvent[];
  hasSecret: boolean;
  paused: boolean;
  stopped: "MAKER_LEFT" | "ADDRESS_UNREADABLE" | null;
  lastAt: string | null;
  lastResult: "WAITING" | "SENT" | "FAILED" | null;
}

export interface Delivery {
  id: string;
  /** One of `EVENTS`, or "test" or "left_out". */
  event: string;
  at: string;
  about: string;
  result: "WAITING" | "SENT" | "FAILED";
  status: number | null;
  reason: string | null;
  tries: number;
  nextAt: string | null;
}

/** What is left out stays as it is. */
export interface WebhookInput {
  name?: string;
  address?: string;
  secret?: string;
  form?: WebhookForm;
  events?: WebhookEvent[];
  appUrl?: string;
}

const WEBHOOK =
  "{ id name host form events hasSecret paused stopped lastAt lastResult }";
const DELIVERY = "{ id at event about result status reason tries nextAt }";

/** Where people open the app, for the links in its messages. */
const here = () => `${location.origin}${location.pathname}`;

export function webhooksOf(base: string, driveId: string) {
  /**
   * One call; its other arguments with their types, as `id: "ID!"`. `what`
   * completes “We couldn’t …”.
   */
  const call = async <T>(
    what: string,
    kind: "query" | "mutation",
    name: string,
    types: Record<string, string>,
    given: Record<string, unknown>,
    fields = "",
  ): Promise<T> => {
    const all = Object.entries({ driveId: "ID!", ...types });
    const { data, error } = await ask<Record<string, T>>(
      base,
      "time-tracking",
      `${kind} (${all.map(([one, type]) => `$${one}: ${type}`).join(", ")}) {
        ${name}(${all.map(([one]) => `${one}: $${one}`).join(", ")}) ${fields}
      }`,
      { driveId, ...given },
    );
    if (!data) throw new ChangeRefused(inWords(error, what));
    return data[name]!;
  };
  const id = { id: "ID!" };
  const input = { input: "TimetrackingWebhookInput!" };
  return {
    list: () =>
      call<{ canKeepAddresses: boolean; webhooks: Webhook[] }>(
        "load the webhooks",
        "query",
        "tt_webhooks",
        {},
        {},
        `{ canKeepAddresses webhooks ${WEBHOOK} }`,
      ),
    deliveries: (webhook: string) =>
      call<Delivery[]>(
        "load what was sent",
        "query",
        "tt_webhookDeliveries",
        id,
        { id: webhook },
        DELIVERY,
      ),
    add: (values: WebhookInput) =>
      call<Webhook>(
        "add the webhook",
        "mutation",
        "tt_addWebhook",
        input,
        { input: { ...values, appUrl: here() } },
        WEBHOOK,
      ),
    change: (webhook: string, values: WebhookInput) =>
      call<Webhook>(
        "save the webhook",
        "mutation",
        "tt_changeWebhook",
        { ...id, ...input },
        { id: webhook, input: { ...values, appUrl: here() } },
        WEBHOOK,
      ),
    pause: (webhook: string, paused: boolean) =>
      call<Webhook>(
        paused ? "pause the webhook" : "start the webhook again",
        "mutation",
        "tt_pauseWebhook",
        { ...id, paused: "Boolean!" },
        { id: webhook, paused },
        WEBHOOK,
      ),
    test: (webhook: string) =>
      call<Delivery>(
        "send the test",
        "mutation",
        "tt_testWebhook",
        id,
        { id: webhook },
        DELIVERY,
      ),
    remove: (webhook: string) =>
      call<boolean>("remove the webhook", "mutation", "tt_removeWebhook", id, {
        id: webhook,
      }),
  };
}
export type WebhookApi = ReturnType<typeof webhooksOf>;
