import type { Workspace } from "./read.js";

/** Team order settles who keeps a name. People with time come after the team. */
export function namedWorkspace(
  workspace: Workspace,
  names: ReadonlyMap<string, string | null>,
  owners: readonly string[],
) {
  const taken = new Set<string>();
  const distinct = (name: string, address: string) => {
    let shown = name;
    for (
      let n = 4;
      n <= address.length && taken.has(shown.toLowerCase());
      n += 2
    )
      shown = `${name} (${address.slice(-n)})`;
    taken.add(shown.toLowerCase());
    return shown;
  };
  const members = workspace.members.map((member) => {
    const address = member.address?.toLowerCase() ?? "";
    const renownName = address ? names.get(address) : null;
    return {
      ...member,
      renownName,
      name: distinct(renownName ?? member.name, address),
    };
  });
  const team = new Set(members.map((m) => m.address?.toLowerCase()));
  const otherNames = new Map<string, string>();
  for (const address of owners) {
    const name = names.get(address);
    if (name && !team.has(address) && !otherNames.has(address))
      otherNames.set(address, distinct(name, address));
  }
  return { ...workspace, members, otherNames };
}

export type NamedWorkspace = ReturnType<typeof namedWorkspace>;

/** Remember each attempt while the same difference remains, even if refused. */
export function namesToSave(
  stored: Workspace,
  shown: NamedWorkspace,
  controls: boolean,
  writable: boolean,
  sent: Map<string, string>,
) {
  if (!controls || !writable) return [];
  const changes = [];
  for (const [i, member] of shown.members.entries()) {
    const { id, name, renownName } = member;
    const before = stored.members[i].name;
    const key = `${stored.id}/${id}`;
    if (before === name) {
      sent.delete(key);
      continue;
    }
    const change = JSON.stringify([before, name]);
    if (renownName === undefined || sent.get(key) === change) continue;
    sent.set(key, change);
    changes.push({ id, name });
  }
  return changes;
}
