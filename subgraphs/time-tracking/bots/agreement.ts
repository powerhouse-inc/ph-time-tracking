/**
 * The contract shared by apps on this Switchboard so that a bot in another app
 * (such as Power Chat) can read and propose changes here. Neither package
 * imports the other, so Time Tracking keeps its own copies of the shapes.
 */

export type Values = Record<string, unknown>;

/** A query or mutation in the name of the bot's owner; rejects on any error. */
export type Call = (
  /** A subgraph by its name; null for the reactor's own. */
  subgraph: string | null,
  query: string,
  variables?: Values,
) => Promise<Values>;

export type BotContext = {
  driveId: string;
  /** The document types an admin opened to the bot; null for all. */
  types: readonly string[] | null;
  /**
   * The bot's owner first, then everybody else who will read the answer:
   * lowercase addresses, and an unknown id for anyone without one.
   */
  readers: readonly string[];
  /** Whoever asked, in lower case; a Power Chat before this field leaves it out. */
  asker?: string;
  now: number;
  signal: AbortSignal;
  ask: Call;
  /** What the chat calls these people, by lowercase address. */
  names(addresses: readonly string[]): Promise<ReadonlyMap<string, string>>;
  /** Kept for one question about one drive. */
  memory: Map<string, unknown>;
};

export type ChangeContext = BotContext & {
  change: Call;
  /** Names, not addresses. */
  by: { bot: string; owner: string; asker: string; decided: string };
  /** The same however often one change is carried out. */
  changeId: string;
};

/** `documents` are all that the text names, by their real ids. */
export type Answer = {
  text: string;
  documents: { id: string; title: string }[];
};

export type Done = Answer & {
  links?: { label: string; at: string }[];
};

export type BotTool = {
  name: string;
  description: string;
  parameters: object;
  reads: true;
  run(args: Values, ctx: BotContext): Promise<Answer>;
};

export type CardLine = { label: string; before?: string; after: string };

/** What a change would do; it is what people say yes to on the card. */
export type Plan = {
  title: string;
  lines: CardLine[];
  /** Every document it changes, and the drive when it adds one. */
  touches: string[];
  /** How those are now: while it stays the same, so does the plan. */
  basis: string;
  todo: unknown;
};

export type BotChange = {
  name: string;
  label: string;
  about: string;
  description: string;
  parameters: object;
  /** Can't be undone. */
  careful: boolean;
  plan(args: Values, ctx: BotContext): Promise<Plan>;
  run(todo: unknown, ctx: ChangeContext): Promise<Done>;
  /** Whether somebody may do this, by their role in the team. */
  may?(who: string, todo: unknown, ctx: BotContext): Promise<boolean>;
};

export type StoredRecord = {
  id: string;
  type: string;
  name: string;
  state: unknown;
};

export type Offer = {
  version: 1;
  editors: string[];
  types: string[];
  name: string;
  about: string;
  instructions: string;
  tools: BotTool[];
  changes: BotChange[];
  clean(
    records: readonly StoredRecord[],
    ctx: BotContext,
  ): Promise<Pick<StoredRecord, "id" | "name" | "state">[]>;
};

export const REGISTRY = Symbol.for("powerhouse.assistants");
export const PACKAGE = "@powerhousedao/ph-time-tracking";

export function leaveOffer(from: string, offer: Offer): void {
  const shared = globalThis as Record<symbol, unknown>;
  const registry = (shared[REGISTRY] ??= new Map()) as Map<string, Offer>;
  registry.set(from, offer);
}

/**
 * A reason in plain words for people. Power Chat only repeats a plain `Error`
 * (by its constructor name), so this keeps the name `"Error"`.
 */
export class Refusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Error";
  }
}
