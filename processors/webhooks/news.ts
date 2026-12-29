/** What a webhook is told, with names instead of ids: from what the documents hold now. */
import type {
  TimeEntry,
  TimesheetState,
} from "../../document-models/timesheet/index.js";
import type { WorkspaceState } from "../../document-models/timetracking-workspace/index.js";
import { sameAddress } from "../../editors/time-tracking/lib/address.js";
import { isZone, secondsOf } from "../../editors/time-tracking/lib/time.js";
import type { Doer } from "./doer.js";
import type { Happened, KnownEntry } from "./happened.js";
import type { WebhookEvent } from "./schema.js";

export interface Work {
  id: string;
  description: string;
  project: { name: string; color: string } | null;
  client: string | null;
  start: string;
  /** Null while the timer runs. */
  end: string | null;
  seconds: number | null;
  billable: boolean;
  tags: readonly string[];
}

interface Told {
  event: WebhookEvent;
  at: string;
  space: { id: string; name: string };
  /** Who did it, and by what means if not by themselves. */
  actor: { name: string; through: string | null };
}

export interface EntryNews extends Told {
  event: Exclude<WebhookEvent, "SETUP_CHANGED">;
  /** Whose time it is. */
  person: { name: string; isActor: boolean };
  entry: Work;
  /** What was different before, if that is known. */
  before: Work | null;
  /** The timer was stopped without keeping its time. */
  isDiscarded: boolean;
  /** Where the person works: their days and clock times are told in it. */
  timeZone: string;
}
export interface SetupNews extends Told {
  event: "SETUP_CHANGED";
  /** "added the project" */
  did: string;
  name: string;
}
export type News = EntryNews | SetupNews;

const EMAIL = /\S@\S+\.\S/;
/** A name that is an e-mail address stays here. */
const shown = (name: string) => (EMAIL.test(name) ? "Someone" : name);

/** What somebody is called; the address of a wallet stays here. */
export function nameOf(
  address: string | null | undefined,
  space: WorkspaceState,
) {
  const name = space.members.find((m) => sameAddress(m.address, address))?.name;
  return name ? shown(name) : "Someone";
}

const isSame = (a: KnownEntry, b: KnownEntry) =>
  JSON.stringify(partsOf(a)) === JSON.stringify(partsOf(b));
const partsOf = (one: KnownEntry) => [
  one.description,
  one.projectId ?? null,
  one.start,
  one.end,
  one.billable,
  one.tags,
];

/** What the steps to one entry came to; null when nothing is different in the end. */
export function outcomeOf(
  { entryId, steps, before }: Extract<Happened, { kind: "ENTRY" }>,
  sheet: TimesheetState,
): {
  event: EntryNews["event"];
  entry: KnownEntry;
  isDiscarded: boolean;
} | null {
  const { running } = sheet;
  const told = (event: EntryNews["event"], entry: KnownEntry) => ({
    event,
    entry,
    isDiscarded: false,
  });
  if (running?.id === entryId) {
    // Filling in what one is doing is no news of its own.
    return steps.includes("started")
      ? told("TIMER_STARTED", { ...running, end: null })
      : null;
  }
  const entry = sheet.entries.find((one: TimeEntry) => one.id === entryId);
  if (!entry) {
    if (!before) return null;
    // A timer whose entry was deleted right after it stopped kept nothing either.
    return before.end === null
      ? { ...told("TIMER_STOPPED", before), isDiscarded: true }
      : told("ENTRY_DELETED", before);
  }
  if (steps.includes("stopped")) return told("TIMER_STOPPED", entry);
  // One that was deleted and put back is what it was.
  if (steps.includes("added") && !steps.includes("deleted"))
    return told("ENTRY_ADDED", entry);
  if (before ? isSame(before, entry) : !steps.includes("changed")) return null;
  return told("ENTRY_CHANGED", entry);
}

function workOf(
  { id, description, projectId, start, end, billable, tags }: KnownEntry,
  { projects, clients }: WorkspaceState,
): Work {
  const project = projects.find((one) => one.id === projectId);
  const client = clients.find((one) => one.id === project?.clientId);
  return {
    id,
    description,
    project: project ? { name: project.name, color: project.color } : null,
    client: client?.name ?? null,
    start,
    end,
    seconds: end === null ? null : secondsOf({ start, end }),
    billable,
    tags,
  };
}

/** Undefined when there is nothing to tell in the end. */
export function newsOf(what: {
  at: Date;
  driveId: string;
  space: WorkspaceState;
  /** The timesheet it happened in; undefined for the space's setup. */
  sheet: TimesheetState | undefined;
  doer: Doer;
  happened: Happened;
}): News | undefined {
  const { space, sheet, doer, happened } = what;
  const told = {
    at: what.at.toISOString(),
    space: { id: what.driveId, name: space.name },
    actor: {
      name: nameOf(doer.address, space),
      through: doer.through ?? null,
    },
  };
  if (happened.kind === "SETUP") {
    const { did, name } = happened;
    return { ...told, event: "SETUP_CHANGED", did, name: shown(name) };
  }
  const outcome = sheet && outcomeOf(happened, sheet);
  if (!outcome) return undefined;
  const { event, entry, isDiscarded } = outcome;
  const { before } = happened;
  return {
    ...told,
    event,
    person: {
      name: nameOf(sheet.ownerAddress, space),
      isActor: sameAddress(doer.address, sheet.ownerAddress),
    },
    entry: workOf(entry, space),
    before: event === "ENTRY_CHANGED" && before ? workOf(before, space) : null,
    isDiscarded,
    timeZone: isZone(sheet.timeZone) ? sheet.timeZone : "UTC",
  };
}
