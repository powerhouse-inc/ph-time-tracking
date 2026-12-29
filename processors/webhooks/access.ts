import type { MayOpen } from "./place.js";

/** What the Switchboard lets an address do in a drive. */
export interface Access {
  mayOpen: MayOpen;
  mayWrite: MayOpen;
}

let access: Access | undefined;

/** The subgraph hands this over: only it is told who may do what. */
export function decideAccessBy(given: Access): void {
  access = given;
}

/** Nobody may, as long as nobody can say. */
export const mayOpen: MayOpen = async (driveId, address) =>
  access !== undefined && (await access.mayOpen(driveId, address));
export const mayWrite: MayOpen = async (driveId, address) =>
  access !== undefined && (await access.mayWrite(driveId, address));
