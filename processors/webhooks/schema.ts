import type { ColumnType } from "kysely";

type Timestamp = ColumnType<Date, Date | string, Date | string>;

/** What a webhook can be told of, as its settings hold it. */
export const EVENTS = [
  "TIMER_STARTED",
  "TIMER_STOPPED",
  "ENTRY_ADDED",
  "ENTRY_CHANGED",
  "ENTRY_DELETED",
  "SETUP_CHANGED",
] as const;
export type WebhookEvent = (typeof EVENTS)[number];

/** A message for a chat, or all fields for a program. */
export const FORMS = ["CHAT", "JSON"] as const;
export type WebhookForm = (typeof FORMS)[number];

export const RESULTS = ["WAITING", "SENT", "FAILED"] as const;
export type DeliveryResult = (typeof RESULTS)[number];

export interface WebhooksTable {
  id: string;
  /** The space it tells about. */
  drive_id: string;
  name: string;
  address_sealed: string;
  /** All that is ever shown of the address. */
  host: string;
  secret_sealed: string | null;
  form: WebhookForm;
  /** JSON: a list means the same to every database as text. */
  events: string;
  paused: boolean;
  /** The admin it works for: once they are no admin any more, it stops. */
  made_by: string;
  /** Where people open the space, for the links in its messages. */
  app_url: string | null;
  created_at: Timestamp;
  /** It is told of nothing that happened before this. */
  active_since: Timestamp;
  last_at: Timestamp | null;
  last_result: DeliveryResult | null;
  /** Changes over the limit that no message has mentioned yet. */
  left_out: number;
  left_out_at: Timestamp | null;
}

/** How far each document was read: every drive's processor brings every change. */
export interface HeadsTable {
  document_id: string;
  head_index: number;
}

/** What is known of each entry, to tell what a change changed. */
export interface EntriesTable {
  /** Of the timesheet and the entry. */
  id: string;
  document_id: string;
  /** JSON: a `KnownEntry`. */
  known: string;
}

/** What happened to one thing, while more may still happen to it. */
export interface NewsTable {
  id: string;
  document_id: string;
  drive_id: string;
  /** JSON: a `Doer`. */
  doer: string;
  /** JSON: a `Happened`. */
  happened: string;
  first_at: Timestamp;
  due_at: Timestamp;
  /** Goes up with each change, so what was read can't be taken after it changed. */
  version: number;
}

export interface DeliveriesTable {
  /** What the receiver gets as `x-time-tracking-delivery`, the same with each try. */
  id: string;
  webhook_id: string;
  at: Timestamp;
  /** Of two at the same time, the one that was written first is smaller. */
  position: number;
  event: string;
  /** What it was about, in a few words. */
  about: string;
  result: DeliveryResult;
  status: number | null;
  reason: string | null;
  tries: number;
  /** While it waits: when it is due, or when its sender must have given up. */
  next_at: Timestamp | null;
  /** While it waits: what is sent. */
  body_sealed: string | null;
}

export interface DB {
  webhooks: WebhooksTable;
  heads: HeadsTable;
  entries: EntriesTable;
  news: NewsTable;
  deliveries: DeliveriesTable;
}
