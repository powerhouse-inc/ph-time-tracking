import {
  GraphQLReactorClient,
  ambientRenownSigner,
  ambientRenownTokenProvider,
  baseDocumentModels,
} from "@powerhousedao/reactor-browser";
import type { PHDocument } from "document-model";
import { hear } from "../from-server.js";
import { readRevisions } from "./access-api.js";
import type { DriveSource, LiveDrive, Revisions } from "./live-drive.js";
import { documentModels } from "../../../document-models/document-models.js";

/**
 * Writes that go straight to a shared drive's server instead of through
 * Connect's copy of it.
 *
 * A Connect that keeps a copy sends new documents to the server later, as a
 * batch the server checks before the document's link to its drive exists:
 * it counts the document as protected with no grants and refuses the whole
 * batch from anyone who is not an admin of the server, and every change
 * behind it waits forever. Created here, a document is checked against the
 * drive it goes into, which every member who may write the drive passes.
 */
const clients = new Map<string, GraphQLReactorClient>();

/** The server's client, signed with the person's Renown identity. */
export function serverClient(base: string): GraphQLReactorClient {
  let client = clients.get(base);
  if (!client) {
    client = new GraphQLReactorClient({
      url: `${base}/graphql`,
      tokenProvider: ambientRenownTokenProvider,
      signer: ambientRenownSigner,
      documentModels: [...baseDocumentModels, ...documentModels],
      realtime: false,
    });
    clients.set(base, client);
  }
  return client;
}

/** Creates a document in the drive on its server; returns its id. */
export async function createOnServer(
  base: string,
  driveId: string,
  name: string,
  documentType: string,
): Promise<string> {
  const client = serverClient(base);
  const document = await client.newDocument(documentType, {
    parentIdentifier: driveId,
  });
  document.header.name = name;
  const created = await client.create(document, driveId);
  return created.header.id;
}

/** As many documents as the client itself asks for in one request. */
const AT_ONCE = 50;
/** After this long without an answer a write may have arrived or not. */
const ANSWER_MS = 60_000;

/** The drive’s server as the live copy reads and writes it. */
export function serverDriveSource(base: string, driveId: string): DriveSource {
  const client = serverClient(base);
  const revisions = async (ids: readonly string[]) => {
    const chunks: (readonly string[])[] = [];
    for (let i = 0; i < ids.length; i += AT_ONCE)
      chunks.push(ids.slice(i, i + AT_ONCE));
    const read = await Promise.all(
      chunks.map((some) => readRevisions(base, some)),
    );
    return new Map(read.flatMap((some) => [...some]));
  };
  return {
    getDrive: () => client.get<PHDocument>(driveId),
    revisions,
    getMany: async (ids) => {
      try {
        return await client.getMany<PHDocument>([...ids]);
      } catch {
        // One refused or missing record fails a batch: ask which ones there are.
        const there = await revisions(ids);
        const some = ids.filter((id) => there.has(id));
        return some.length > 0 ? client.getMany<PHDocument>(some) : [];
      }
    },
    execute: (id, actions) =>
      client.execute<PHDocument>(
        id,
        "main",
        [...actions],
        AbortSignal.timeout(ANSWER_MS),
      ),
  };
}

/** Changes that come together are read together. */
const TOGETHER_MS = 300;

/**
 * Listens to what changes on the server and has the drive’s live copy read
 * what it doesn’t have yet; the person’s own changes are in it already. `onUp`
 * runs each time the connection stands: what changed before, nobody told.
 */
export function startLiveFeed(
  base: string,
  driveId: string,
  live: LiveDrive,
  onUp: () => void,
  source: Pick<DriveSource, "getMany"> = serverDriveSource(base, driveId),
): () => void {
  const told = new Map<string, Revisions>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const read = async () => {
    timer = undefined;
    const ids = [...told].flatMap(([id, at]) => (live.has(id, at) ? [] : id));
    told.clear();
    if (ids.length === 0) return;
    const documents = await source.getMany(ids);
    await live.change({ type: "UPDATED", documents });
  };
  const stop = hear(
    `${base}/graphql`,
    ({ type, documents, context }) => {
      const mine = documents.filter(({ header }) => live.holds(header.id));
      if (type === "deleted") {
        void live.change({
          type: "DELETED",
          documents: mine as unknown as PHDocument[],
        });
        return;
      }
      for (const { header } of mine) told.set(header.id, header.revision ?? {});
      const { parentId, childId = "" } = context ?? {};
      const isOther =
        type === (live.holds(childId) ? "child_removed" : "child_added");
      // The list of files changed, whatever revision was told with it.
      if (parentId === driveId && isOther)
        told.set(driveId, { global: Infinity });
      if (told.size === 0) return;
      timer ??= setTimeout(
        () => void read().catch(() => live.refresh()),
        TOGETHER_MS,
      );
    },
    onUp,
  );
  return () => {
    clearTimeout(timer);
    stop();
  };
}
