import { TimetrackingRead } from "../../processors/timetracking-read/index.js";
import type {
  ClientRow,
  MemberRow,
  ProjectRow,
  TimeEntryRow,
} from "../../processors/timetracking-read/schema.js";
import {
  canSeeTeamReport,
  enrichEntries,
  filterByRange,
  summaryByClient,
  summaryByDay,
  summaryByMember,
  summaryByProject,
} from "./lib.js";
import {
  Subgraph,
  type SchemaBuilder,
  type SubgraphSchemaEntry,
} from "@powerhousedao/reactor-api";
import { ph } from "document-model";
import {
  TimetrackingClientSummary,
  TimetrackingDaySummary,
  TimetrackingEntry,
  TimetrackingMemberSummary,
  TimetrackingProjectSummary,
  TimetrackingWorkspaceClient,
  TimetrackingWorkspaceMember,
  TimetrackingWorkspaceProject,
} from "./schema.js";

interface RangeArgs {
  driveId: string;
  ownerAddress?: string | null;
  from?: string | null;
  to?: string | null;
}

export class TimetrackingReadSubgraph extends Subgraph {
  static override readonly subgraphName = "timetracking-read";
  readonly #fetchEntries = {
    ["fetchEntries"]: async (driveId: string) =>
      (await TimetrackingRead.query(driveId, this.relationalDb)
        .selectFrom("tt_time_entries")
        .selectAll()
        .execute()) as TimeEntryRow[],
  }["fetchEntries"];

  readonly #fetchProjects = {
    ["fetchProjects"]: async (driveId: string) =>
      (await TimetrackingRead.query(driveId, this.relationalDb)
        .selectFrom("tt_projects")
        .selectAll()
        .execute()) as ProjectRow[],
  }["fetchProjects"];

  readonly #fetchClients = {
    ["fetchClients"]: async (driveId: string) =>
      (await TimetrackingRead.query(driveId, this.relationalDb)
        .selectFrom("tt_clients")
        .selectAll()
        .execute()) as ClientRow[],
  }["fetchClients"];

  readonly #fetchMembers = {
    ["fetchMembers"]: async (driveId: string) =>
      (await TimetrackingRead.query(driveId, this.relationalDb)
        .selectFrom("tt_members")
        .selectAll()
        .execute()) as MemberRow[],
  }["fetchMembers"];

  readonly #loadEnriched = {
    ["loadEnriched"]: async (args: RangeArgs) => {
      const [entries, projects, clients] = await Promise.all([
        this.#fetchEntries(args.driveId),
        this.#fetchProjects(args.driveId),
        this.#fetchClients(args.driveId),
      ]);
      const scoped = args.ownerAddress
        ? entries.filter((e) => e.ownerAddress === args.ownerAddress)
        : entries;
      const ranged = filterByRange(scoped, args.from, args.to);
      return enrichEntries(ranged, projects, clients);
    },
  }["loadEnriched"];

  readonly #tt_timeEntries = async (_p: unknown, args: RangeArgs) =>
    this.#loadEnriched(args);

  readonly #tt_summaryByDay = async (_p: unknown, args: RangeArgs) =>
    summaryByDay(await this.#loadEnriched(args));

  readonly #tt_summaryByProject = async (_p: unknown, args: RangeArgs) =>
    summaryByProject(await this.#loadEnriched(args));

  readonly #tt_summaryByClient = async (_p: unknown, args: RangeArgs) =>
    summaryByClient(await this.#loadEnriched(args));

  readonly #tt_teamReport = async (
    _p: unknown,
    args: {
      driveId: string;
      callerAddress?: string | null;
      from?: string | null;
      to?: string | null;
    },
  ) => {
    const members = await this.#fetchMembers(args.driveId);
    const caller = args.callerAddress
      ? members.find((m) => m.address === args.callerAddress)
      : undefined;
    const nameByAddress = new Map(
      members
        .filter((m) => m.address)
        .map((m) => [m.address as string, m.name]),
    );

    // Advisory gating: non-managerial callers only see their own totals.
    const ownerAddress = canSeeTeamReport(caller?.role)
      ? undefined
      : (args.callerAddress ?? undefined);

    const enriched = await this.#loadEnriched({
      driveId: args.driveId,
      ownerAddress,
      from: args.from,
      to: args.to,
    });
    return summaryByMember(enriched, nameByAddress);
  };

  readonly #tt_workspaceMembers = async (
    _p: unknown,
    args: { driveId: string },
  ) => {
    const members = await this.#fetchMembers(args.driveId);
    return members.map((m) => ({
      localId: m.localId,
      address: m.address,
      did: m.did,
      name: m.name,
      avatarUrl: m.avatarUrl,
      role: m.role,
      status: m.status,
    }));
  };

  readonly #tt_workspaceProjects = async (
    _p: unknown,
    args: { driveId: string },
  ) => {
    const [projects, clients] = await Promise.all([
      this.#fetchProjects(args.driveId),
      this.#fetchClients(args.driveId),
    ]);
    const clientById = new Map(clients.map((c) => [c.localId, c]));
    return projects.map((p) => ({
      localId: p.localId,
      name: p.name,
      clientId: p.clientId,
      clientName: p.clientId
        ? (clientById.get(p.clientId)?.name ?? null)
        : null,
      color: p.color,
      billable: p.billable,
      status: p.status,
    }));
  };

  readonly #tt_workspaceClients = async (
    _p: unknown,
    args: { driveId: string },
  ) => {
    const clients = await this.#fetchClients(args.driveId);
    return clients.map((c) => ({
      localId: c.localId,
      name: c.name,
      status: c.status,
    }));
  };
  additionalContextFields = {};
  async onSetup() {}
  async onDisconnect() {}

  static override getSchema(
    schema: SchemaBuilder<TimetrackingReadSubgraph>,
  ): readonly SubgraphSchemaEntry<TimetrackingReadSubgraph>[] {
    return [
      schema.query("tt_timeEntries", {
        args: {
          driveId: ph.ID({ required: true }),
          ownerAddress: ph.String(),
          from: ph.String(),
          to: ph.String(),
        },
        type: ph.list(ph.ref(TimetrackingEntry, { required: true }), {
          required: true,
        }),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_timeEntries(parent, args),
      }),
      schema.query("tt_summaryByDay", {
        args: {
          driveId: ph.ID({ required: true }),
          ownerAddress: ph.String(),
          from: ph.String(),
          to: ph.String(),
        },
        type: ph.list(ph.ref(TimetrackingDaySummary, { required: true }), {
          required: true,
        }),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_summaryByDay(parent, args),
      }),
      schema.query("tt_summaryByProject", {
        args: {
          driveId: ph.ID({ required: true }),
          ownerAddress: ph.String(),
          from: ph.String(),
          to: ph.String(),
        },
        type: ph.list(ph.ref(TimetrackingProjectSummary, { required: true }), {
          required: true,
        }),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_summaryByProject(parent, args),
      }),
      schema.query("tt_summaryByClient", {
        args: {
          driveId: ph.ID({ required: true }),
          ownerAddress: ph.String(),
          from: ph.String(),
          to: ph.String(),
        },
        type: ph.list(ph.ref(TimetrackingClientSummary, { required: true }), {
          required: true,
        }),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_summaryByClient(parent, args),
      }),
      schema.query("tt_teamReport", {
        args: {
          driveId: ph.ID({ required: true }),
          callerAddress: ph.String(),
          from: ph.String(),
          to: ph.String(),
        },
        type: ph.list(ph.ref(TimetrackingMemberSummary, { required: true }), {
          required: true,
        }),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_teamReport(parent, args),
      }),
      schema.query("tt_workspaceMembers", {
        args: { driveId: ph.ID({ required: true }) },
        type: ph.list(ph.ref(TimetrackingWorkspaceMember, { required: true }), {
          required: true,
        }),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_workspaceMembers(parent, args),
      }),
      schema.query("tt_workspaceProjects", {
        args: { driveId: ph.ID({ required: true }) },
        type: ph.list(
          ph.ref(TimetrackingWorkspaceProject, { required: true }),
          { required: true },
        ),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_workspaceProjects(parent, args),
      }),
      schema.query("tt_workspaceClients", {
        args: { driveId: ph.ID({ required: true }) },
        type: ph.list(ph.ref(TimetrackingWorkspaceClient, { required: true }), {
          required: true,
        }),
        resolve: ({ parent, args, subgraph }) =>
          subgraph.#tt_workspaceClients(parent, args),
      }),
    ];
  }
}
