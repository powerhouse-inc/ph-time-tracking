/**
 * The webhooks of a space, for the admins who run it. An address or a secret is
 * only ever an input: nothing here gives one back.
 */
import type { SchemaBuilder } from "@powerhousedao/reactor-api";
import { ph } from "document-model";
import {
  canKeepAddresses,
  createWebhook,
  listDeliveries,
  listWebhooks,
  pauseWebhook,
  removeWebhook,
  testWebhook,
  updateWebhook,
} from "../../processors/webhooks/api.js";
import { EVENTS, FORMS, RESULTS } from "../../processors/webhooks/schema.js";
import type { TimeTrackingSubgraph } from "./index.js";
import { refusal, theSpaceIn, type Request } from "./space.js";

const required = { required: true } as const;
const list = <T extends Parameters<typeof ph.ref>[0]>(type: T) =>
  ph.list(ph.ref(type, required), required);

const Event = ph.enum("TimetrackingWebhookEvent", { values: EVENTS });
const Form = ph.enum("TimetrackingWebhookForm", { values: FORMS });
const Result = ph.enum("TimetrackingDeliveryResult", { values: RESULTS });
const Stop = ph.enum("TimetrackingWebhookStop", {
  values: ["MAKER_LEFT", "ADDRESS_UNREADABLE"],
});

const Webhook = ph.object("TimetrackingWebhook", {
  fields: {
    id: ph.ID(required),
    name: ph.String(required),
    host: ph.String({
      required: true,
      description: "All that is ever shown of the address.",
    }),
    form: ph.ref(Form, required),
    events: list(Event),
    hasSecret: ph.Boolean(required),
    paused: ph.Boolean(required),
    stopped: ph.ref(Stop),
    madeBy: ph.String(required),
    lastAt: ph.String(),
    lastResult: ph.ref(Result),
  },
});

const WebhookList = ph.object("TimetrackingWebhookList", {
  fields: {
    canKeepAddresses: ph.Boolean({
      required: true,
      description: "False when the server has no key to encrypt with.",
    }),
    webhooks: list(Webhook),
  },
});

const Delivery = ph.object("TimetrackingWebhookDelivery", {
  fields: {
    id: ph.ID(required),
    at: ph.String(required),
    event: ph.String(required),
    about: ph.String(required),
    result: ph.ref(Result, required),
    status: ph.Int(),
    reason: ph.String(),
    tries: ph.Int(required),
    nextAt: ph.String(),
  },
});

const WebhookInput = ph.input("TimetrackingWebhookInput", {
  description: "A field that is left out stays as it is.",
  fields: {
    name: ph.String(),
    address: ph.String(),
    secret: ph.String({ description: "Empty takes it away." }),
    form: ph.ref(Form),
    events: ph.list(ph.ref(Event, required)),
    appUrl: ph.String({ description: "Where people open the space." }),
  },
});

/** The space, for an admin who is signed in: each webhook works for somebody. */
async function runBy(
  subgraph: TimeTrackingSubgraph,
  driveId: string,
  request: Request,
) {
  const space = await theSpaceIn(subgraph, driveId, request);
  if (!space.caller || !space.rights.controls)
    throw refusal("Only an admin of this space may do this.");
  return { ...space, caller: space.caller };
}

export function webhookEntries(schema: SchemaBuilder<TimeTrackingSubgraph>) {
  const drive = { driveId: ph.ID(required) };
  const one = { ...drive, id: ph.ID(required) };
  const input = ph.ref(WebhookInput, required);
  return [
    schema.query("tt_webhooks", {
      args: drive,
      type: ph.ref(WebhookList, required),
      resolve: async ({ args, request, subgraph }) => {
        const { driveId } = await runBy(subgraph, args.driveId, request);
        return {
          canKeepAddresses: canKeepAddresses(),
          webhooks: await listWebhooks(driveId),
        };
      },
    }),
    schema.query("tt_webhookDeliveries", {
      args: one,
      type: list(Delivery),
      resolve: async ({ args, request, subgraph }) => {
        const { driveId } = await runBy(subgraph, args.driveId, request);
        return listDeliveries(driveId, args.id);
      },
    }),
    schema.mutation("tt_addWebhook", {
      args: { ...drive, input },
      type: ph.ref(Webhook, required),
      resolve: async ({ args, request, subgraph }) =>
        createWebhook(await runBy(subgraph, args.driveId, request), args.input),
    }),
    schema.mutation("tt_changeWebhook", {
      args: { ...one, input },
      type: ph.ref(Webhook, required),
      resolve: async ({ args, request, subgraph }) =>
        updateWebhook(
          await runBy(subgraph, args.driveId, request),
          args.id,
          args.input,
        ),
    }),
    schema.mutation("tt_pauseWebhook", {
      args: { ...one, paused: ph.Boolean(required) },
      type: ph.ref(Webhook, required),
      resolve: async ({ args, request, subgraph }) => {
        const { driveId } = await runBy(subgraph, args.driveId, request);
        return pauseWebhook(driveId, args.id, args.paused);
      },
    }),
    schema.mutation("tt_testWebhook", {
      args: one,
      type: ph.ref(Delivery, required),
      resolve: async ({ args, request, subgraph }) => {
        const space = await runBy(subgraph, args.driveId, request);
        return testWebhook(
          space.driveId,
          args.id,
          space.caller,
          space.workspace,
        );
      },
    }),
    schema.mutation("tt_removeWebhook", {
      args: one,
      type: ph.Boolean(required),
      resolve: async ({ args, request, subgraph }) => {
        const { driveId } = await runBy(subgraph, args.driveId, request);
        return removeWebhook(driveId, args.id);
      },
    }),
  ];
}
