/**
 * Version 1 of the TimetrackingWorkspace document model: its metadata, its state
 * types and its operations' inputs. One document holds a team's setup.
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
    /** How many hours a week the person is meant to work. */
    weeklyHours: ph.Float(),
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
    /** How many hours the project should take. */
    estimatedHours: ph.Float(),
    status: ph.ref(EntityStatus, { required: true }),
  },
});

export const TimetrackingWorkspaceState = ph.object(
  "TimetrackingWorkspaceState",
  {
    fields: {
      name: ph.String({ required: true }),
      /** What the hourly rates are in, as a code of three letters. */
      currency: ph.String(),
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

export const SetCurrencyInput = ph.input("SetCurrencyInput", {
  fields: { currency: ph.String({ required: true }) },
});

export const AddMemberInput = ph.input("AddMemberInput", {
  fields: {
    id: ph.OID({ required: true }),
    address: ph.String(),
    did: ph.String(),
    name: ph.String({ required: true }),
    avatarUrl: ph.URL(),
    role: ph.ref(MemberRole, { required: true }),
    weeklyHours: ph.Float(),
  },
});

export const UpdateMemberInput = ph.input("UpdateMemberInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String(),
    address: ph.String(),
    avatarUrl: ph.URL(),
    status: ph.ref(MemberStatus),
    weeklyHours: ph.Float(),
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
    estimatedHours: ph.Float(),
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
    estimatedHours: ph.Float(),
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
        currency: null,
        members: [],
        clients: [],
        projects: [],
      },
    },
  },
});
