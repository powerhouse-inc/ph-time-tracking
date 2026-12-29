import type {
  IProcessorHostModule,
  IRelationalDb,
  ProcessorFactoryBuilder,
  ProcessorFilter,
} from "@powerhousedao/reactor-browser";
import type { PHDocumentHeader } from "document-model";
import { mayOpen } from "./access.js";
import { startWebhooks } from "./api.js";
import { namedHosts } from "./config.js";
import { DOCUMENT_TYPES, Gatherer } from "./gatherer.js";
import { up } from "./migrations.js";
import { placesOf } from "./place.js";
import { Webhooks } from "./processor.js";
import type { DB } from "./schema.js";
import type { Db } from "./store.js";

const NAMESPACE = Webhooks.getNamespace("");

type Opened = { store: IRelationalDb<DB>; gatherer: Gatherer };

async function open(module: IProcessorHostModule): Promise<Opened> {
  const store = await module.relationalDb.createNamespace<DB>(NAMESPACE);
  await up(store);
  const db = store as unknown as Db;
  const places = placesOf(module);
  const now = () => Date.now();
  const gatherer = new Gatherer(db, places, now);
  const courier = startWebhooks({
    db,
    places,
    mayOpen,
    now,
    named: namedHosts,
  });
  gatherer.onGathered = (due) => courier.wakeAt(due);
  return { store, gatherer };
}

/** The store `opened` belongs to: a restart in one process brings a new one. */
let openedFor: unknown;
let opened: Promise<Opened> | undefined;

export const webhooksFactoryBuilder: ProcessorFactoryBuilder =
  (module: IProcessorHostModule) => async (driveHeader: PHDocumentHeader) => {
    if (openedFor !== module.relationalDb) {
      openedFor = module.relationalDb;
      opened = undefined;
    }
    opened ??= open(module);
    // The next drive tries again, or one failure would stop them all.
    const { store, gatherer } = await opened.catch((error: unknown) => {
      opened = undefined;
      throw error;
    });
    const filter: ProcessorFilter = {
      branch: ["main"],
      documentId: ["*"],
      documentType: DOCUMENT_TYPES,
      scope: ["global", "document"],
    };
    const processor = new Webhooks(NAMESPACE, filter, store, driveHeader.id);
    processor.gatherer = gatherer;
    return [
      {
        processor,
        filter,
        // An update counts as a new processor: what was before isn't news.
        startFrom: "current",
        id: "time-tracking-webhooks",
      },
    ];
  };
