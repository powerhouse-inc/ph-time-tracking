import { addDocument, dispatchActions } from "@powerhousedao/reactor-browser";
import type { Action } from "document-model";
import { connection } from "../operations/data/connection.js";

/**
 * How a finance editor changes other documents of its drive: the way the
 * Operations app does when it is open around it, and Connect's own otherwise.
 */
export function changesTo(driveId: string): {
  base: string | undefined;
  create: (name: string, documentType: string) => Promise<string>;
  write: (id: string, actions: Action[]) => Promise<unknown>;
} {
  try {
    return connection();
  } catch {
    return {
      base: undefined,
      create: async (name, documentType) =>
        (await addDocument(driveId, name, documentType)).id,
      write: (id, actions) => dispatchActions(actions, id),
    };
  }
}
