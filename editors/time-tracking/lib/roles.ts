import type {
  Role,
  WorkspaceState,
} from "document-models/timetracking-workspace";
import { sameAddress } from "./address.js";

export const ROLE_NAMES: Record<Role, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  BILLING: "Billing",
  MEMBER: "Member",
};

/** The team's member with an address; undefined for someone who isn't in it, or not any more. */
export const memberOf = (
  { members }: Pick<WorkspaceState, "members">,
  address: string | undefined,
) =>
  members.find(
    (m) => m.status !== "ARCHIVED" && sameAddress(m.address, address),
  );

const MANAGING: Role[] = ["ADMIN", "MANAGER", "BILLING"];

const admins = ({ members }: WorkspaceState) =>
  members.filter(
    (m) => m.role === "ADMIN" && m.status !== "ARCHIVED" && m.address,
  );

/** What a person may do in the app, by their role. */
export interface Rights {
  /** Sees everybody's time and what it is worth; sets up projects and clients. */
  manages: boolean;
  /** Runs the team: its people and roles, the settings, and other people's time. */
  controls: boolean;
}

export function rightsIn(
  workspace: WorkspaceState,
  address: string | undefined,
): Rights {
  // A space whose last admin is gone can still be run, or nobody could repair it.
  if (admins(workspace).length === 0) return { manages: true, controls: true };
  const role = memberOf(workspace, address)?.role;
  return {
    manages: !!role && MANAGING.includes(role),
    controls: role === "ADMIN",
  };
}
