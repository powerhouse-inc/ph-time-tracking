import type { TimeEntry } from "document-models/timesheet";
import type { Client, Project } from "document-models/timetracking-workspace";
import { PROJECT_COLORS } from "./colors.js";
import type { Person, Sheet, Workspace } from "./read.js";
import type { TogglRow } from "./toggl.js";

const key = (name: string) => name.trim().toLowerCase();
export const personKey = ({ name, email }: TogglRow) =>
  email ? "email:" + key(email) : "name:" + key(name);

export function teamOf({ members }: Workspace): Person[] {
  return members.flatMap(({ name, address, status }) =>
    address && status !== "ARCHIVED"
      ? [{ name, address: address.toLowerCase() }]
      : [],
  );
}

export function matchPeople(
  rows: readonly TogglRow[],
  team: readonly Person[],
  me?: Person,
) {
  const people = Map.groupBy(rows, personKey);
  const names = new Map(
    team.map((person) => [key(person.name), person.address]),
  );
  return Array.from(people, ([id, entries]) => {
    const { name, email } = entries[0];
    const address = people.size === 1 ? me?.address : names.get(key(name));
    return { id, name, email, entries, address: address ?? "" };
  });
}

type NewClient = Pick<Client, "id" | "name">;
type NewProject = Pick<
  Project,
  "id" | "name" | "clientId" | "color" | "billable"
>;
export interface ImportPlan {
  workspaceId: string;
  clients: NewClient[];
  projects: NewProject[];
  entries: { owner: Person; entry: TimeEntry; project: string }[];
  duplicates: number;
  omitted: number;
}

const projectKey = (name: string, client: string) =>
  JSON.stringify([key(name), key(client)]);
/** Without the project: that may have got another name or client since. */
const entryKey = (
  address: string,
  { start, end, description }: Pick<TimeEntry, "start" | "end" | "description">,
) => JSON.stringify([address, Date.parse(start), Date.parse(end), description]);

interface HeldProject {
  name: string;
  /** With its client. */
  full: string;
}

/** The id of this selection gives each new record a stable id through retries. */
export function planImport(
  rows: readonly TogglRow[],
  workspace: Workspace,
  sheets: readonly Sheet[],
  assignments: ReadonlyMap<string, string>,
  id: string,
): ImportPlan {
  const plan: ImportPlan = {
    workspaceId: workspace.id,
    clients: [],
    projects: [],
    entries: [],
    duplicates: 0,
    omitted: 0,
  };
  const team = new Map(
    teamOf(workspace).map((person) => [person.address, person]),
  );
  const clients = new Map(
    workspace.clients.map((client) => [key(client.name), client.id]),
  );
  const clientNames = new Map(workspace.clients.map((c) => [c.id, c.name]));
  const projects = new Map<string, NewProject>(
    workspace.projects.map((project) => [
      projectKey(project.name, clientNames.get(project.clientId ?? "") ?? ""),
      project,
    ]),
  );
  // An export without clients still means the project of that name.
  const byName = new Map(
    workspace.projects.map((project) => [key(project.name), project]),
  );
  const created = new Set<string>();
  const colors = PROJECT_COLORS.map(([, color]) => ({
    color,
    used: workspace.projects.filter((p) => p.color === color).length,
  }));
  const tags = new Map<string, string>();
  /** The projects of the entries of each kind: every one stands for one row. */
  const held = new Map<string, HeldProject[]>();
  const seen = new Set<string>();
  const projectOf = new Map(workspace.projects.map((p) => [p.id, p]));
  for (const sheet of sheets) {
    const address = sheet.ownerAddress?.toLowerCase() ?? "";
    for (const entry of sheet.entries) {
      const identity = entryKey(address, entry);
      const project = projectOf.get(entry.projectId ?? "");
      const name = project?.name ?? "";
      const client = clientNames.get(project?.clientId ?? "") ?? "";
      const like = held.get(identity) ?? [];
      like.push({ name: key(name), full: projectKey(name, client) });
      held.set(identity, like);
      for (const tag of entry.tags) tags.set(key(tag), tag);
    }
    for (const tag of sheet.running?.tags ?? []) tags.set(key(tag), tag);
  }
  const ownerOf = (row: TogglRow) =>
    team.get(assignments.get(personKey(row))?.toLowerCase() ?? "");
  /** Takes an entry that is like this row, if there is one left. */
  const take = (
    row: TogglRow,
    owner: Person,
    isMeant: (one: HeldProject) => boolean = () => true,
  ) => {
    const left = held.get(entryKey(owner.address, row)) ?? [];
    const at = left.findIndex(isMeant);
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  };
  // Rows whose project is still the same come first, or a like row of another
  // project would take their entry.
  const known = new Set<TogglRow>();
  for (const row of rows) {
    const owner = ownerOf(row);
    if (!owner) continue;
    const full = projectKey(row.project, row.client);
    const id = entryKey(owner.address, row) + full;
    if (seen.has(id)) continue;
    seen.add(id);
    const isSame = (one: HeldProject) =>
      row.client.trim() ? one.full === full : one.name === key(row.project);
    if (take(row, owner, isSame)) known.add(row);
  }
  seen.clear();
  for (const [i, row] of rows.entries()) {
    const owner = ownerOf(row);
    if (!owner) {
      plan.omitted++;
      continue;
    }
    const { start, end, description, billable } = row;
    const name = row.project.trim();
    const client = row.client.trim();
    const projectName = projectKey(name, client);
    const identity = entryKey(owner.address, row);
    const repeated = seen.has(identity + projectName);
    seen.add(identity + projectName);
    if (repeated || known.has(row) || take(row, owner)) {
      plan.duplicates++;
      continue;
    }
    let project = name
      ? (projects.get(projectName) ??
        (client ? undefined : byName.get(key(name))))
      : undefined;
    const projectId = project?.id ?? (name ? id + "-p" + i : null);
    if (projectId && !project) {
      let clientId = clients.get(key(client)) ?? null;
      if (client && !clientId) {
        clientId = id + "-c" + i;
        clients.set(key(client), clientId);
        plan.clients.push({ id: clientId, name: client });
      }
      const least = colors.reduce((a, b) => (a.used <= b.used ? a : b));
      least.used++;
      project = { id: projectId, name, clientId, color: least.color, billable };
      projects.set(projectName, project);
      created.add(project.id);
      plan.projects.push(project);
    } else if (project && billable && created.has(project.id))
      project.billable = true;
    const labels = new Set<string>();
    for (const tag of row.tags) {
      const label = key(tag);
      if (!label) continue;
      if (!tags.has(label)) tags.set(label, tag.trim());
      labels.add(tags.get(label)!);
    }
    const entry = {
      id: id + "-e" + i,
      start,
      end,
      description,
      projectId,
      billable,
      tags: [...labels],
    };
    plan.entries.push({ owner, entry, project: project?.name ?? "" });
  }
  return plan;
}
