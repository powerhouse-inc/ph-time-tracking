import type { Action, PHDocument } from "document-model";

/** The way from the app's calls to the open drive's documents. */
export interface Connection {
  /** The address of the server that keeps the drive; undefined for one kept in this browser. */
  base: string | undefined;
  /** The drive's documents as they are now, not as a view last showed them. */
  documents: () => Promise<readonly PHDocument[]>;
  /** Changes a document; throws with the reason when a change is refused. */
  write: (id: string, actions: readonly Action[]) => Promise<void>;
  /** Creates a document in the drive; returns its id. */
  create: (name: string, documentType: string) => Promise<string>;
}

let current: Connection | undefined;

/** Opens the connection of the drive on the screen; returns how to close it. */
export function connect(connection: Connection): () => void {
  current = connection;
  return () => {
    if (current === connection) current = undefined;
  };
}

export function connection(): Connection {
  if (!current) throw new Error("The space has not loaded yet.");
  return current;
}
