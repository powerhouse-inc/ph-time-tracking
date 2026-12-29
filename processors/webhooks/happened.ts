/**
 * What happened to one entry, or to one part of a space, as it is gathered for
 * a few seconds: a new entry whose words and project are filled in one after the
 * other is one piece of news. Only what is different in the end counts.
 */
import type { TimeEntry } from "../../document-models/timesheet/index.js";
import type { Action } from "document-model";
import { ROLE_NAMES } from "../../editors/time-tracking/lib/roles.js";
import type {
  Role,
  WorkspaceState,
} from "../../document-models/timetracking-workspace/index.js";

/** An entry as it was last seen; one whose timer runs has no end. */
export type KnownEntry = Omit<TimeEntry, "end"> & { end: string | null };

export type Step = "started" | "stopped" | "discarded" | "added" | "changed";

export type Happened =
  | {
      kind: "ENTRY";
      entryId: string;
      steps: (Step | "deleted")[];
      /** As it was before the first step; null for a new one or an unknown one. */
      before: KnownEntry | null;
    }
  | { kind: "SETUP"; did: string; name: string };

/** The two as one, `next` being the later. */
export function together(before: Happened, next: Happened): Happened {
  if (before.kind === "ENTRY" && next.kind === "ENTRY")
    return { ...before, steps: [...before.steps, ...next.steps] };
  // Whoever is added gets a status and a role at once: that is part of it.
  return before.kind === "SETUP" && before.did.startsWith("added")
    ? { ...next, ...before }
    : next;
}

interface SetupInput {
  id?: string;
  name?: string | null;
  role?: Role;
  status?: string | null;
  currency?: string;
}

/** What a change to the space's setup did, in words; null for what nobody has to hear. */
export function setupChange(
  { type, input }: Pick<Action, "type" | "input">,
  workspace: WorkspaceState,
): { about: string; happened: Happened } | null {
  const given = input as SetupInput;
  const said = (did: string, name = "", about = given.id ?? type) => ({
    about,
    happened: { kind: "SETUP" as const, did, name },
  });
  const [, verb, what] =
    /^(ADD|UPDATE|ARCHIVE)_(PROJECT|CLIENT|MEMBER)$/.exec(type) ?? [];
  if (verb && what) {
    const all = {
      PROJECT: workspace.projects,
      CLIENT: workspace.clients,
      MEMBER: workspace.members,
    }[what as "PROJECT" | "CLIENT" | "MEMBER"];
    const name = given.name ?? all.find((one) => one.id === given.id)?.name;
    if (!name) return null;
    const noun = what === "MEMBER" ? "" : ` the ${what.toLowerCase()}`;
    if (verb === "ADD")
      return said(
        what === "MEMBER" ? "added to the team:" : `added${noun}`,
        name,
      );
    if (verb === "ARCHIVE" || given.status === "ARCHIVED")
      return said(
        what === "MEMBER" ? "removed from the team:" : `archived${noun}`,
        name,
      );
    if (given.status === "ACTIVE")
      return said(
        what === "MEMBER" ? "brought back to the team:" : `brought back${noun}`,
        name,
      );
    return said(`changed${noun}`, name);
  }
  switch (type) {
    case "SET_MEMBER_ROLE": {
      const member = workspace.members.find((one) => one.id === given.id);
      return member && given.role
        ? said(`gave the role ${ROLE_NAMES[given.role]} to`, member.name)
        : null;
    }
    case "SET_WORKSPACE_NAME":
      return said("named the space", given.name ?? "");
    case "SET_CURRENCY":
      return said("set the currency to", given.currency ?? "");
    default:
      return null;
  }
}
