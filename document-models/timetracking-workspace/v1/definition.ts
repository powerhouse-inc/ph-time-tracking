/**
 * Version 1 of the TimetrackingWorkspace document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const MemberRole = ph.enum("MemberRole", {
  values: ["ADMIN", "MANAGER", "MEMBER", "BILLING"],
});

export const MemberStatus = ph.enum("MemberStatus", {
  values: ["ACTIVE", "INVITED", "ARCHIVED"],
});

export const Member = ph.object("Member", {
  fields: {
    id: ph.OID({ required: true }),
    address: ph.String(),
    did: ph.String(),
    name: ph.String({ required: true }),
    avatarUrl: ph.URL(),
    role: ph.ref(MemberRole, { required: true }),
    status: ph.ref(MemberStatus, { required: true }),
  },
});

export const EntityStatus = ph.enum("EntityStatus", {
  values: ["ACTIVE", "ARCHIVED"],
});

export const Client = ph.object("Client", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String({ required: true }),
    status: ph.ref(EntityStatus, { required: true }),
  },
});

export const Project = ph.object("Project", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String({ required: true }),
    clientId: ph.OID(),
    color: ph.String({ required: true }),
    billable: ph.Boolean({ required: true }),
    hourlyRate: ph.Money(),
    /** The project in a scope of work this one's hours are spent on. */
    sowProjectId: ph.String(),
    status: ph.ref(EntityStatus, { required: true }),
  },
});

export const TimetrackingWorkspaceState = ph.object(
  "TimetrackingWorkspaceState",
  {
    fields: {
      name: ph.String({ required: true }),
      members: ph.list(ph.ref(Member, { required: true }), { required: true }),
      clients: ph.list(ph.ref(Client, { required: true }), { required: true }),
      projects: ph.list(ph.ref(Project, { required: true }), {
        required: true,
      }),
    },
  },
);

export const SetWorkspaceNameInput = ph.input("SetWorkspaceNameInput", {
  fields: { name: ph.String({ required: true }) },
});

export const AddMemberInput = ph.input("AddMemberInput", {
  fields: {
    id: ph.OID({ required: true }),
    address: ph.String(),
    did: ph.String(),
    name: ph.String({ required: true }),
    avatarUrl: ph.URL(),
    role: ph.ref(MemberRole, { required: true }),
  },
});

export const UpdateMemberInput = ph.input("UpdateMemberInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String(),
    address: ph.String(),
    avatarUrl: ph.URL(),
    status: ph.ref(MemberStatus),
  },
});

export const SetMemberRoleInput = ph.input("SetMemberRoleInput", {
  fields: {
    id: ph.OID({ required: true }),
    role: ph.ref(MemberRole, { required: true }),
  },
});

export const ArchiveMemberInput = ph.input("ArchiveMemberInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const AddClientInput = ph.input("AddClientInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String({ required: true }),
  },
});

export const UpdateClientInput = ph.input("UpdateClientInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String(),
    status: ph.ref(EntityStatus),
  },
});

export const ArchiveClientInput = ph.input("ArchiveClientInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const AddProjectInput = ph.input("AddProjectInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String({ required: true }),
    clientId: ph.OID(),
    color: ph.String({ required: true }),
    billable: ph.Boolean({ required: true }),
    hourlyRate: ph.Money(),
  },
});

export const UpdateProjectInput = ph.input("UpdateProjectInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String(),
    clientId: ph.OID(),
    color: ph.String(),
    billable: ph.Boolean(),
    hourlyRate: ph.Money(),
    sowProjectId: ph.String(),
    status: ph.ref(EntityStatus),
  },
});

export const ArchiveProjectInput = ph.input("ArchiveProjectInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const timetrackingWorkspaceModel = defineDocumentModel({
  id: "powerhouse/timetracking-workspace",
  name: "TimetrackingWorkspace",
  description:
    "Members, clients, and projects with role-based access for time tracking.",
  extension: "phtw",
  version: 1,
  author: { name: "Powerhouse", website: "https://www.powerhouse.inc/" },

  scopes: {
    global: {
      schema: TimetrackingWorkspaceState,
      initialValue: {
        name: "",
        members: [],
        clients: [],
        projects: [],
      },
    },
  },
});
