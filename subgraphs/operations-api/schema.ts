/**
 * The types of the timetracking-read subgraph, as `ph` descriptors.
 */
import { ph } from "document-model";

export const TimetrackingEntry = ph.object("TimetrackingEntry", {
  fields: {
    entryId: ph.ID({ required: true }),
    timesheetId: ph.ID({ required: true }),
    ownerAddress: ph.String(),
    entryLocalId: ph.ID({ required: true }),
    description: ph.String({ required: true }),
    projectId: ph.ID(),
    projectName: ph.String(),
    projectColor: ph.String(),
    clientId: ph.ID(),
    clientName: ph.String(),
    startTime: ph.String({ required: true }),
    endTime: ph.String({ required: true }),
    durationSeconds: ph.Int({ required: true }),
    billable: ph.Boolean({ required: true }),
    tags: ph.list(ph.String({ required: true }), { required: true }),
    day: ph.String({ required: true }),
    week: ph.String({ required: true }),
    month: ph.String({ required: true }),
    year: ph.Int({ required: true }),
  },
});

export const TimetrackingDaySummary = ph.object("TimetrackingDaySummary", {
  fields: {
    day: ph.String({ required: true }),
    durationSeconds: ph.Int({ required: true }),
    billableSeconds: ph.Int({ required: true }),
  },
});

export const TimetrackingProjectSummary = ph.object(
  "TimetrackingProjectSummary",
  {
    fields: {
      projectId: ph.ID(),
      projectName: ph.String(),
      color: ph.String(),
      durationSeconds: ph.Int({ required: true }),
      billableSeconds: ph.Int({ required: true }),
    },
  },
);

export const TimetrackingClientSummary = ph.object(
  "TimetrackingClientSummary",
  {
    fields: {
      clientId: ph.ID(),
      clientName: ph.String(),
      durationSeconds: ph.Int({ required: true }),
      billableSeconds: ph.Int({ required: true }),
    },
  },
);

export const TimetrackingMemberSummary = ph.object(
  "TimetrackingMemberSummary",
  {
    fields: {
      address: ph.String(),
      name: ph.String(),
      durationSeconds: ph.Int({ required: true }),
      billableSeconds: ph.Int({ required: true }),
    },
  },
);

export const TimetrackingWorkspaceMember = ph.object(
  "TimetrackingWorkspaceMember",
  {
    fields: {
      localId: ph.ID({ required: true }),
      address: ph.String(),
      did: ph.String(),
      name: ph.String({ required: true }),
      avatarUrl: ph.String(),
      role: ph.String({ required: true }),
      status: ph.String({ required: true }),
    },
  },
);

export const TimetrackingWorkspaceProject = ph.object(
  "TimetrackingWorkspaceProject",
  {
    fields: {
      localId: ph.ID({ required: true }),
      name: ph.String({ required: true }),
      clientId: ph.ID(),
      clientName: ph.String(),
      color: ph.String({ required: true }),
      billable: ph.Boolean({ required: true }),
      status: ph.String({ required: true }),
    },
  },
);

export const TimetrackingWorkspaceClient = ph.object(
  "TimetrackingWorkspaceClient",
  {
    fields: {
      localId: ph.ID({ required: true }),
      name: ph.String({ required: true }),
      status: ph.String({ required: true }),
    },
  },
);

export const OperationsWalletTransfer = ph.object("OperationsWalletTransfer", {
  fields: {
    uniqueId: ph.ID({ required: true }),
    counterParty: ph.String({ required: true }),
    value: ph.String({ required: true }),
    token: ph.String({ required: true }),
    txHash: ph.String({ required: true }),
    blockNumber: ph.Int({ required: true }),
    datetime: ph.String({ required: true }),
    direction: ph.String({ required: true }),
  },
});
