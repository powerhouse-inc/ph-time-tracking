/**
 * The TimetrackingWorkspace management operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddClientInput,
  AddMemberInput,
  AddProjectInput,
  ArchiveClientInput,
  ArchiveMemberInput,
  ArchiveProjectInput,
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
  MemberNotFoundError,
  ProjectNotFoundError,
} from "../errors.js";

export const timetrackingWorkspaceManagement =
  timetrackingWorkspaceModel.module("management", {
    description: "Manage members, clients, and projects.",
    operations: (scopes) => ({
      setWorkspaceName: scopes.global({
        input: SetWorkspaceNameInput,
        reduce(state, _input, { action }) {
          state.name = action.input.name;
        },
      }),
      addMember: scopes.global({
        input: AddMemberInput,
        errors: [DuplicateMemberError],
        reduce(state, _input, { action }) {
          const address = action.input.address?.toLowerCase();
          if (
            state.members.some(
              (m) =>
                m.id === action.input.id ||
                (address && m.address?.toLowerCase() === address),
            )
          ) {
            throw new DuplicateMemberError(
              "Member id or address already exists",
            );
          }
          state.members.push({
            id: action.input.id,
            address: action.input.address ?? null,
            did: action.input.did ?? null,
            name: action.input.name,
            avatarUrl: action.input.avatarUrl ?? null,
            role: action.input.role,
            status: "INVITED",
          });
        },
      }),
      updateMember: scopes.global({
        input: UpdateMemberInput,
        errors: [MemberNotFoundError, DuplicateMemberError],
        reduce(state, _input, { action }) {
          const member = state.members.find((m) => m.id === action.input.id);
          if (!member) throw new MemberNotFoundError("Member not found");
          const address = action.input.address?.toLowerCase();
          if (
            address &&
            state.members.some(
              (m) => m !== member && m.address?.toLowerCase() === address,
            )
          )
            throw new DuplicateMemberError("Member address already exists");
          // An address given as null is taken away; one left out stays.
          if (action.input.address !== undefined)
            member.address = action.input.address || null;
          if (action.input.name) member.name = action.input.name;
          if (action.input.avatarUrl) member.avatarUrl = action.input.avatarUrl;
          if (action.input.status) member.status = action.input.status;
        },
      }),
      setMemberRole: scopes.global({
        input: SetMemberRoleInput,
        errors: [MemberNotFoundError],
        reduce(state, _input, { action }) {
          const member = state.members.find((m) => m.id === action.input.id);
          if (!member) throw new MemberNotFoundError("Member not found");
          member.role = action.input.role;
        },
      }),
      archiveMember: scopes.global({
        input: ArchiveMemberInput,
        errors: [MemberNotFoundError],
        reduce(state, _input, { action }) {
          const member = state.members.find((m) => m.id === action.input.id);
          if (!member) throw new MemberNotFoundError("Member not found");
          member.status = "ARCHIVED";
        },
      }),
      addClient: scopes.global({
        input: AddClientInput,
        errors: [DuplicateClientError],
        reduce(state, _input, { action }) {
          if (state.clients.some((c) => c.id === action.input.id)) {
            throw new DuplicateClientError("Client id already exists");
          }
          state.clients.push({
            id: action.input.id,
            name: action.input.name,
            status: "ACTIVE",
          });
        },
      }),
      updateClient: scopes.global({
        input: UpdateClientInput,
        errors: [ClientNotFoundError],
        reduce(state, _input, { action }) {
          const client = state.clients.find((c) => c.id === action.input.id);
          if (!client) throw new ClientNotFoundError("Client not found");
          if (action.input.name) client.name = action.input.name;
          if (action.input.status) client.status = action.input.status;
        },
      }),
      archiveClient: scopes.global({
        input: ArchiveClientInput,
        errors: [ClientNotFoundError],
        reduce(state, _input, { action }) {
          const client = state.clients.find((c) => c.id === action.input.id);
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
        reduce(state, _input, { action }) {
          if (state.projects.some((p) => p.id === action.input.id)) {
            throw new DuplicateProjectError("Project id already exists");
          }
          if (
            action.input.clientId &&
            !state.clients.some((c) => c.id === action.input.clientId)
          ) {
            throw new ClientNotFoundError("Client not found");
          }
          state.projects.push({
            id: action.input.id,
            name: action.input.name,
            clientId: action.input.clientId ?? null,
            color: action.input.color,
            billable: action.input.billable,
            hourlyRate: action.input.hourlyRate ?? null,
            sowProjectId: null,
            status: "ACTIVE",
          });
        },
      }),
      updateProject: scopes.global({
        input: UpdateProjectInput,
        errors: [ProjectNotFoundError],
        reduce(state, _input, { action }) {
          const project = state.projects.find((p) => p.id === action.input.id);
          if (!project) throw new ProjectNotFoundError("Project not found");
          if (action.input.name) project.name = action.input.name;
          // A client or rate given as null is taken away; one left out stays.
          if (action.input.clientId !== undefined)
            project.clientId = action.input.clientId || null;
          if (action.input.color) project.color = action.input.color;
          if (
            action.input.billable !== undefined &&
            action.input.billable !== null
          )
            project.billable = action.input.billable;
          if (action.input.hourlyRate !== undefined)
            project.hourlyRate = action.input.hourlyRate;
          if (action.input.sowProjectId !== undefined)
            project.sowProjectId = action.input.sowProjectId || null;
          if (action.input.status) project.status = action.input.status;
        },
      }),
      archiveProject: scopes.global({
        input: ArchiveProjectInput,
        errors: [ProjectNotFoundError],
        reduce(state, _input, { action }) {
          const project = state.projects.find((p) => p.id === action.input.id);
          if (!project) throw new ProjectNotFoundError("Project not found");
          project.status = "ARCHIVED";
        },
      }),
    }),
  });
