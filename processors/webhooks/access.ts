import type { MayOpen } from "./place.js";

let ask: MayOpen | undefined;

/** The subgraph hands this over: only it is told who may open what. */
export function decideAccessBy(mayOpen: MayOpen): void {
  ask = mayOpen;
}

/** Nobody may, as long as nobody can say. */
export const mayOpen: MayOpen = async (driveId, address) =>
  ask !== undefined && (await ask(driveId, address));
