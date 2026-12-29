/**
 * What a bot may look at: the space as its owner sees it, and of that only what
 * everybody who reads the answer may see by their role. So a bot of an admin
 * tells an employee about their own time and nobody else's.
 */
import { sameAddress } from "../../../editors/time-tracking/lib/address.js";
import type {
  Sheet,
  Workspace,
} from "../../../editors/time-tracking/lib/read.js";
import { rowsOf, type Row } from "../../../editors/time-tracking/lib/report.js";
import { rightsIn } from "../../../editors/time-tracking/lib/roles.js";
import { isZone } from "../../../editors/time-tracking/lib/time.js";
import { Refusal, type BotContext, type Values } from "./agreement.js";

export const TIMESHEET = "powerhouse/timesheet";
export const WORKSPACE = "powerhouse/timetracking-workspace";
export const SUBGRAPH = "time-tracking";

export interface Look {
  workspace: Workspace;
  /** All that the bot's owner may see. */
  sheets: Sheet[];
}

/**
 * Read once for each question. What is open to the bot is asked every time and
 * never remembered: a chat may clean one kind of document and name only that
 * one here, and the next tool of the same question has both.
 */
export async function lookAt(ctx: BotContext): Promise<Look> {
  if (
    ctx.types &&
    ![TIMESHEET, WORKSPACE].every((one) => ctx.types!.includes(one))
  )
    throw new Refusal(
      "Time Tracking isn’t open to this bot. A chat admin can tick Timesheets and Team, projects and clients in the bot’s Connected apps.",
    );
  const known = ctx.memory.get(SUBGRAPH) as Promise<Look> | undefined;
  if (known) return known;
  const look = read(ctx);
  ctx.memory.set(SUBGRAPH, look);
  return look;
}

async function read(ctx: BotContext): Promise<Look> {
  const { tt_space: space } = (await ctx.ask(
    SUBGRAPH,
    "query TimeTrackingForBot($driveId: ID!) { tt_space(driveId: $driveId) }",
    { driveId: ctx.driveId },
  )) as { tt_space: Look | null };
  if (space) return space;
  throw new Refusal(
    "Time Tracking isn’t set up in this drive yet. Somebody does that by opening it.",
  );
}

const manages = ({ workspace }: Look, address: string) =>
  rightsIn(workspace, address).manages;

/** Whether an answer here may tell about this person's time. */
export const isOpenHere = (
  look: Look,
  { asker, readers }: BotContext,
  address: string | null | undefined,
): boolean =>
  // Whoever asks for their own time wants it told here.
  sameAddress(asker, address) ||
  readers.every(
    (reader) => sameAddress(reader, address) || manages(look, reader),
  );

/** What work is worth is only for those who manage the space. */
export const isWorthOpen = (look: Look, { readers }: BotContext): boolean =>
  readers.every((reader) => manages(look, reader));

export const openSheets = (look: Look, ctx: BotContext): Sheet[] =>
  look.sheets.filter((sheet) => isOpenHere(look, ctx, sheet.ownerAddress));

export const openRows = (look: Look, ctx: BotContext): Row[] =>
  rowsOf(openSheets(look, ctx), look.workspace);

/* ---- people ---- */

export interface Somebody {
  /** In lower case. */
  address: string;
  name: string;
  isActive: boolean;
}

const same = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/** The team with their addresses; whoever has none has no time either. */
export const peopleOf = ({ workspace }: Look): Somebody[] =>
  workspace.members.flatMap(({ address, name, status }) =>
    address
      ? [
          {
            address: address.toLowerCase(),
            name,
            isActive: status !== "ARCHIVED",
          },
        ]
      : [],
  );

const sorry = (name: string, asker: boolean) =>
  asker
    ? "This chat doesn’t say who is asking. Give the name of the person who asked."
    : `Nobody in the team is called ${name}.`;

/** The person meant by a name, as the team or the chat calls them. */
export async function somebodyCalled(
  name: string,
  look: Look,
  ctx: BotContext,
): Promise<Somebody> {
  const people = peopleOf(look);
  const isMe = /^(me|myself|i|my|mine)$/i.test(name.trim());
  if (isMe && ctx.asker) {
    const me = people.find((one) => one.address === ctx.asker);
    if (me) return me;
    throw new Refusal("Whoever asked isn’t in the Time Tracking team.");
  }
  if (isMe) throw new Refusal(sorry(name, true));
  const inChat = await ctx.names(people.map((one) => one.address));
  const calls = (one: Somebody) =>
    [one.name, inChat.get(one.address) ?? "", one.address].filter(Boolean);
  const tests: ((one: string) => boolean)[] = [
    (one) => same(one, name),
    (one) => same(one.split(/\s/)[0]!, name),
  ];
  for (const test of tests) {
    const found = people.filter((one) => calls(one).some(test));
    const active = found.filter((one) => one.isActive);
    const [first, ...others] = active.length ? active : found;
    if (first && others.length === 0) return first;
    if (first)
      throw new Refusal(
        `More than one person is called ${name}: ${[first, ...others].map((one) => one.name).join(", ")}. Ask who is meant.`,
      );
  }
  throw new Refusal(sorry(name, false));
}

/** Whether the bot's owner sees somebody's time: it never tells more than that. */
const isOwners = (
  look: Look,
  { readers: [owner] }: BotContext,
  { address }: Somebody,
): boolean => sameAddress(owner, address) || manages(look, owner!);

export const mayTell = (
  look: Look,
  ctx: BotContext,
  person: Somebody,
): boolean =>
  isOpenHere(look, ctx, person.address) && isOwners(look, ctx, person);

/** Refuses what somebody who reads the answer may not see, and says how it can be asked. */
export function requireOpen(
  look: Look,
  ctx: BotContext,
  person: Somebody,
): void {
  if (isOpenHere(look, ctx, person.address)) {
    if (isOwners(look, ctx, person)) return;
    throw new Refusal(
      `Whoever this bot belongs to may not see the time of ${person.name}, so the bot can’t either.`,
    );
  }
  throw new Refusal(
    `Not everybody who reads this chat may see the time of ${person.name}. People see their own time, and admins, managers and billing see everybody’s. Asking the bot in a private chat may help.`,
  );
}

/* ---- the rest of the space ---- */

/** The time zone an answer is in: a person's own, or else of whoever is asking. */
export function zoneFor(
  look: Look,
  ctx: BotContext,
  person?: Pick<Somebody, "address">,
): string {
  const candidates = [person?.address, ctx.asker, ...ctx.readers.toReversed()];
  for (const address of candidates) {
    const zone = look.sheets.find((sheet) =>
      sameAddress(sheet.ownerAddress, address),
    )?.timeZone;
    if (isZone(zone)) return zone;
  }
  return "UTC";
}

/** The one thing with a name; `what` is what it is called in a sentence. */
export function named<T extends { name: string; status: string }>(
  all: readonly T[],
  name: string,
  what: string,
): T {
  const found = all.filter((one) => same(one.name, name));
  const one = found.find(({ status }) => status !== "ARCHIVED") ?? found[0];
  if (one) return one;
  const active = all.filter(({ status }) => status !== "ARCHIVED");
  throw new Refusal(
    `There is no ${what} called ${name}. There ${active.length ? `are: ${active.map((other) => other.name).join(", ")}` : "are none yet"}.`,
  );
}

export function textIn(args: Values, name: string): string | undefined {
  const value = args[name];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/**
 * Enough of an entry's id to find it again, and short enough for an AI to copy.
 * All entries of one import begin alike and end in a number.
 */
export const refOf = (id: string): string =>
  id.slice(0, 8) + (/-e\d+$/.exec(id)?.[0] ?? "");

export const sheetTitle = (name: string): string => `Timesheet of ${name}`;
