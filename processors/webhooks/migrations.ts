import type { IRelationalDb } from "@powerhousedao/reactor-browser";

const ID = "varchar(255)";

/** Older versions go on working on the same tables: only ever add to them. */
export async function up(db: IRelationalDb<any>): Promise<void> {
  await db.schema
    .createTable("webhooks")
    .addColumn("id", ID, (col) => col.primaryKey())
    .addColumn("drive_id", ID, (col) => col.notNull())
    .addColumn("name", "text", (col) => col.notNull())
    .addColumn("address_sealed", "text", (col) => col.notNull())
    .addColumn("host", "text", (col) => col.notNull())
    .addColumn("secret_sealed", "text")
    .addColumn("form", "text", (col) => col.notNull())
    .addColumn("events", "text", (col) => col.notNull())
    .addColumn("paused", "boolean", (col) => col.notNull())
    .addColumn("made_by", ID, (col) => col.notNull())
    .addColumn("app_url", "text")
    .addColumn("created_at", "timestamptz", (col) => col.notNull())
    .addColumn("active_since", "timestamptz", (col) => col.notNull())
    .addColumn("last_at", "timestamptz")
    .addColumn("last_result", "text")
    .addColumn("left_out", "integer", (col) => col.notNull())
    .addColumn("left_out_at", "timestamptz")
    .ifNotExists()
    .execute();
  await db.schema
    .createIndex("webhooks_drive")
    .on("webhooks")
    .column("drive_id")
    .ifNotExists()
    .execute();

  await db.schema
    .createTable("heads")
    .addColumn("document_id", ID, (col) => col.primaryKey())
    .addColumn("head_index", "integer", (col) => col.notNull())
    .ifNotExists()
    .execute();
  await db.schema
    .createTable("entries")
    .addColumn("id", "text", (col) => col.primaryKey())
    .addColumn("document_id", ID, (col) => col.notNull())
    .addColumn("known", "text", (col) => col.notNull())
    .ifNotExists()
    .execute();
  await db.schema
    .createIndex("entries_document")
    .on("entries")
    .column("document_id")
    .ifNotExists()
    .execute();

  await db.schema
    .createTable("news")
    .addColumn("id", "text", (col) => col.primaryKey())
    .addColumn("document_id", ID, (col) => col.notNull())
    .addColumn("drive_id", ID, (col) => col.notNull())
    .addColumn("doer", "text", (col) => col.notNull())
    .addColumn("happened", "text", (col) => col.notNull())
    .addColumn("first_at", "timestamptz", (col) => col.notNull())
    .addColumn("due_at", "timestamptz", (col) => col.notNull())
    .addColumn("version", "integer", (col) => col.notNull())
    .ifNotExists()
    .execute();
  await db.schema
    .createIndex("news_due")
    .on("news")
    .column("due_at")
    .ifNotExists()
    .execute();

  await db.schema
    .createTable("deliveries")
    .addColumn("id", ID, (col) => col.primaryKey())
    .addColumn("webhook_id", ID, (col) => col.notNull())
    .addColumn("at", "timestamptz", (col) => col.notNull())
    .addColumn("position", "integer", (col) => col.notNull())
    .addColumn("event", "text", (col) => col.notNull())
    .addColumn("about", "text", (col) => col.notNull())
    .addColumn("result", "text", (col) => col.notNull())
    .addColumn("status", "integer")
    .addColumn("reason", "text")
    .addColumn("tries", "integer", (col) => col.notNull())
    .addColumn("next_at", "timestamptz")
    .addColumn("body_sealed", "text")
    .ifNotExists()
    .execute();
  await db.schema
    .createIndex("deliveries_newest")
    .on("deliveries")
    .columns(["webhook_id", "at"])
    .ifNotExists()
    .execute();
  await db.schema
    .createIndex("deliveries_due")
    .on("deliveries")
    .columns(["result", "next_at"])
    .ifNotExists()
    .execute();
}
