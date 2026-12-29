/**
 * Who is behind what the Switchboard signs itself, such as a timer that a bot
 * started for somebody. An operation has no room for that, so whoever sends one
 * notes it here, and the webhooks look it up moments later. It lasts as long as
 * this server runs.
 */
import type { OperationWithContext } from "document-model";

export interface Doer {
  /** In lower case; null when nobody can be told. */
  address: string | null;
  /** By what means, such as "the bot Helper". */
  through?: string;
}

const MOST = 5_000;
// One for the process, however often this module is loaded.
const KEY = Symbol.for("time-tracking.doers");
const noted = ((globalThis as { [KEY]?: Map<string, Doer> })[KEY] ??=
  new Map());

export function noteDoer(actionIds: readonly string[], doer: Doer): void {
  for (const id of actionIds) noted.set(id, doer);
  for (const id of noted.keys()) {
    if (noted.size <= MOST) break;
    noted.delete(id);
  }
}

/** Whoever is noted for it, or else whoever signed it. */
export function doerOf({ operation }: OperationWithContext): Doer {
  const { id, context } = operation.action;
  const address = context?.signer?.user.address;
  return noted.get(id) ?? { address: address?.toLowerCase() || null };
}
