import type { MayOpen } from "./place.js";

/** What the Switchboard lets an address do in a drive. */
export interface Access {
  mayOpen: MayOpen;
  mayWrite: MayOpen;
}

const access = Promise.withResolvers<Access>();

/** The subgraph hands this over: only it is told who may do what. */
export const decideAccessBy = (given: Access): void => access.resolve(given);

// Processors start before subgraphs. Until it is known who may what, what is
// due waits: a "no" would throw away everything a restart left.
export const mayOpen: MayOpen = async (...of) =>
  (await access.promise).mayOpen(...of);
export const mayWrite: MayOpen = async (...of) =>
  (await access.promise).mayWrite(...of);
