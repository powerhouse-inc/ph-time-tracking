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

const MANAGING: Role[] = ["ADMIN", "MANAGER", "BILLING"];

const admins = ({ members }: WorkspaceState) =>
  members.filter(
    (m) => m.role === "ADMIN" && m.status !== "ARCHIVED" && m.address,
  );

/** Whether a person sets up projects, clients and people, and sees everybody's hours. */
export function managesIn(
  workspace: WorkspaceState,
  address: string | undefined,
): boolean {
  // A space whose last admin is gone can still be run, or nobody could repair it.
  if (admins(workspace).length === 0) return true;
  return workspace.members.some(
    (m) =>
      m.status !== "ARCHIVED" &&
      sameAddress(m.address, address) &&
      MANAGING.includes(m.role),
  );
}

export function isLastAdmin(workspace: WorkspaceState, id: string): boolean {
  const [admin, ...others] = admins(workspace);
  return admin?.id === id && others.length === 0;
}
