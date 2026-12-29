/**
 * The TimetrackingWorkspace management operations of version 1: their errors and reducers.
 */
import type { Member } from "../../index.js";
import {
  AddClientInput,
  AddMemberInput,
  AddProjectInput,
  ArchiveClientInput,
  ArchiveMemberInput,
  ArchiveProjectInput,
  SetCurrencyInput,
  SetMemberRoleInput,
  SetWorkspaceNameInput,
  timetrackingWorkspaceModel,
  UpdateClientInput,
  UpdateMemberInput,
  UpdateProjectInput,
} from "../definition.js";
import {
  ClientNotFoundError,
  DuplicateClientError,
  DuplicateMemberError,
  DuplicateProjectError,
  LastAdminError,
  MemberNotFoundError,
  ProjectNotFoundError,
  UnknownCurrencyError,
} from "../errors.js";

type Person = Pick<Member, "address" | "role" | "status">;

const runsSpace = ({ address, role, status }: Person) =>
  !!address && role === "ADMIN" && status !== "ARCHIVED";

/** Without an admin nobody could run the space, so everybody would have to. */
function keepAnAdmin(
  members: readonly Person[],
  member: Person,
  change: Partial<Person>,
) {
  const after = { ...member, ...change };
  const stays =
    runsSpace(after) &&
    after.address?.toLowerCase() === member.address?.toLowerCase();
  const hasOther = members.some((one) => one !== member && runsSpace(one));
  if (runsSpace(member) && !stays && !hasOther)
    throw new LastAdminError(
      "The space needs an admin. Give someone else that role first.",
    );
}

export const timetrackingWorkspaceManagement =
  timetrackingWorkspaceModel.module("management", {
    description: "Manage members, clients, and projects.",
    operations: (scopes) => ({
      setWorkspaceName: scopes.global({
        input: SetWorkspaceNameInput,
        reduce(state, input) {
          state.name = input.name;
        },
      }),
      setCurrency: scopes.global({
        input: SetCurrencyInput,
        errors: [UnknownCurrencyError],
        reduce(state, input) {
          const currency = input.currency.toUpperCase();
          if (!/^[A-Z]{3}$/.test(currency))
            throw new UnknownCurrencyError("A currency has three letters");
          state.currency = currency;
        },
      }),
      addMember: scopes.global({
        input: AddMemberInput,
        errors: [DuplicateMemberError],
        reduce(state, input) {
          const address = input.address?.toLowerCase();
          if (
            state.members.some(
              (m) =>
                m.id === input.id ||
                (address && m.address?.toLowerCase() === address),
            )
          ) {
            throw new DuplicateMemberError(
              "Member id or address already exists",
            );
          }
          state.members.push({
            id: input.id,
            address: input.address ?? null,
            did: input.did ?? null,
            name: input.name,
            avatarUrl: input.avatarUrl ?? null,
            role: input.role,
            status: "INVITED",
            weeklyHours: input.weeklyHours ?? null,
          });
        },
      }),
      updateMember: scopes.global({
        input: UpdateMemberInput,
        errors: [MemberNotFoundError, DuplicateMemberError, LastAdminError],
        reduce(state, input) {
          const member = state.members.find((m) => m.id === input.id);
          if (!member) throw new MemberNotFoundError("Member not found");
          const address = input.address?.toLowerCase();
          if (
            address &&
            state.members.some(
              (m) => m !== member && m.address?.toLowerCase() === address,
            )
          )
            throw new DuplicateMemberError("Member address already exists");
          // An address or number of hours given as null is taken away.
          const change = {
            ...(input.address !== undefined && {
              address: input.address || null,
            }),
            ...(input.status && { status: input.status }),
          };
          keepAnAdmin(state.members, member, change);
          Object.assign(member, change);
          if (input.name) member.name = input.name;
          if (input.avatarUrl) member.avatarUrl = input.avatarUrl;
          if (input.weeklyHours !== undefined)
            member.weeklyHours = input.weeklyHours;
        },
      }),
      setMemberRole: scopes.global({
        input: SetMemberRoleInput,
        errors: [MemberNotFoundError, LastAdminError],
        reduce(state, input) {
          const member = state.members.find((m) => m.id === input.id);
          if (!member) throw new MemberNotFoundError("Member not found");
          keepAnAdmin(state.members, member, { role: input.role });
          member.role = input.role;
        },
      }),
      archiveMember: scopes.global({
        input: ArchiveMemberInput,
        errors: [MemberNotFoundError, LastAdminError],
        reduce(state, input) {
          const member = state.members.find((m) => m.id === input.id);
          if (!member) throw new MemberNotFoundError("Member not found");
          keepAnAdmin(state.members, member, { status: "ARCHIVED" });
          member.status = "ARCHIVED";
        },
      }),
      addClient: scopes.global({
        input: AddClientInput,
        errors: [DuplicateClientError],
        reduce(state, input) {
          if (state.clients.some((c) => c.id === input.id)) {
            throw new DuplicateClientError("Client id already exists");
          }
          state.clients.push({
            id: input.id,
            name: input.name,
            status: "ACTIVE",
          });
        },
      }),
      updateClient: scopes.global({
        input: UpdateClientInput,
        errors: [ClientNotFoundError],
        reduce(state, input) {
          const client = state.clients.find((c) => c.id === input.id);
          if (!client) throw new ClientNotFoundError("Client not found");
          if (input.name) client.name = input.name;
          if (input.status) client.status = input.status;
        },
      }),
      archiveClient: scopes.global({
        input: ArchiveClientInput,
        errors: [ClientNotFoundError],
        reduce(state, input) {
          const client = state.clients.find((c) => c.id === input.id);
          if (!client) throw new ClientNotFoundError("Client not found");
          client.status = "ARCHIVED";
        },
      }),
      addProject: scopes.global({
        input: AddProjectInput,
        errors: [
          DuplicateProjectError,
          ClientNotFoundError.describe("The referenced client does not exist."),
        ],
        reduce(state, input) {
          if (state.projects.some((p) => p.id === input.id)) {
            throw new DuplicateProjectError("Project id already exists");
          }
          if (
            input.clientId &&
            !state.clients.some((c) => c.id === input.clientId)
          ) {
            throw new ClientNotFoundError("Client not found");
          }
          state.projects.push({
            id: input.id,
            name: input.name,
            clientId: input.clientId ?? null,
            color: input.color,
            billable: input.billable,
            hourlyRate: input.hourlyRate ?? null,
            estimatedHours: input.estimatedHours ?? null,
            status: "ACTIVE",
          });
        },
      }),
      updateProject: scopes.global({
        input: UpdateProjectInput,
        errors: [
          ProjectNotFoundError,
          ClientNotFoundError.describe("The referenced client does not exist."),
        ],
        reduce(state, input) {
          const project = state.projects.find((p) => p.id === input.id);
          if (!project) throw new ProjectNotFoundError("Project not found");
          if (
            input.clientId &&
            !state.clients.some((c) => c.id === input.clientId)
          )
            throw new ClientNotFoundError("Client not found");
          if (input.name) project.name = input.name;
          // A client or rate given as null is taken away; one left out stays.
          if (input.clientId !== undefined)
            project.clientId = input.clientId || null;
          if (input.color) project.color = input.color;
          if (input.billable !== undefined && input.billable !== null)
            project.billable = input.billable;
          if (input.hourlyRate !== undefined)
            project.hourlyRate = input.hourlyRate;
          if (input.estimatedHours !== undefined)
            project.estimatedHours = input.estimatedHours;
          if (input.status) project.status = input.status;
        },
      }),
      archiveProject: scopes.global({
        input: ArchiveProjectInput,
        errors: [ProjectNotFoundError],
        reduce(state, input) {
          const project = state.projects.find((p) => p.id === input.id);
          if (!project) throw new ProjectNotFoundError("Project not found");
          project.status = "ARCHIVED";
        },
      }),
    }),
  });
