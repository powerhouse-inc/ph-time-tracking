import {
  Subgraph,
  type SchemaBuilder,
  type SubgraphSchemaEntry,
} from "@powerhousedao/reactor-api";
import { ph } from "document-model";
import { Timesheet } from "../../document-models/timesheet/index.js";
import { TimetrackingWorkspace } from "../../document-models/timetracking-workspace/index.js";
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
import {
  summaryByClient,
  summaryByDay,
  summaryByMember,
  summaryByProject,
  timeEntries,
  type Range,
} from "./time.js";

type Request = Parameters<Subgraph["assertCanRead"]>[1];
interface TimeArgs extends Range {
  driveId: string;
  ownerAddress?: string | null;
}

const listOf = <T extends Parameters<typeof ph.ref>[0]>(type: T) =>
  ph.list(ph.ref(type, { required: true }), { required: true });

/** As many documents of one kind as one question reads. */
const MOST_DOCUMENTS = 1000;

/**
 * The time in a drive for tools outside Connect. Every answer is read from the
 * documents themselves, and only from those the caller may read.
 */
export class TimeTrackingSubgraph extends Subgraph {
  static override readonly subgraphName = "time-tracking";

  /** The drive's documents of a type that the caller may read. */
  private async readable(driveId: string, type: string, request: Request) {
    const drive = await this.assertCanRead(driveId, request);
    const { read } = this.clientsOf(request);
    const parentId = await this.resolveCanonicalDocumentId(
      drive.fetchIdentifier,
      request,
    );
    const { results } = await read.find({ parentId, type }, undefined, {
      cursor: "",
      limit: MOST_DOCUMENTS,
    });
    const allowed = new Set<string>(
      await this.filterReadableDocumentIds(
        results.map((document) => document.header.id),
        request,
      ),
    );
    return results.filter((document) => allowed.has(document.header.id));
  }

  private async workspace(driveId: string, request: Request) {
    const documents = await this.readable(
      driveId,
      TimetrackingWorkspace.documentModel.global.id,
      request,
    );
    return (
      documents.find((document) =>
        TimetrackingWorkspace.utils.isDocumentOfType(document),
      )?.state.global ?? null
    );
  }

  private async entries(
    { driveId, ownerAddress, from, to }: TimeArgs,
    request: Request,
  ) {
    const [documents, workspace] = await Promise.all([
      this.readable(driveId, Timesheet.documentModel.global.id, request),
      this.workspace(driveId, request),
    ]);
    const owner = ownerAddress?.toLowerCase();
    const sheets = documents.flatMap((document) =>
      Timesheet.utils.isDocumentOfType(document) &&
      (!owner || document.state.global.ownerAddress?.toLowerCase() === owner)
        ? [{ id: document.header.id, state: document.state.global }]
        : [],
    );
    return timeEntries(sheets, workspace, { from, to });
  }

  static override getSchema(
    schema: SchemaBuilder<TimeTrackingSubgraph>,
  ): readonly SubgraphSchemaEntry<TimeTrackingSubgraph>[] {
    const time = {
      driveId: ph.ID({ required: true }),
      ownerAddress: ph.String(),
      from: ph.String(),
      to: ph.String(),
    };
    const drive = { driveId: ph.ID({ required: true }) };
    return [
      schema.query("tt_timeEntries", {
        args: time,
        type: listOf(TimetrackingEntry),
        resolve: ({ args, request, subgraph }) =>
          subgraph.entries(args, request),
      }),
      schema.query("tt_summaryByDay", {
        args: time,
        type: listOf(TimetrackingDaySummary),
        resolve: async ({ args, request, subgraph }) =>
          summaryByDay(await subgraph.entries(args, request)),
      }),
      schema.query("tt_summaryByProject", {
        args: time,
        type: listOf(TimetrackingProjectSummary),
        resolve: async ({ args, request, subgraph }) =>
          summaryByProject(await subgraph.entries(args, request)),
      }),
      schema.query("tt_summaryByClient", {
        args: time,
        type: listOf(TimetrackingClientSummary),
        resolve: async ({ args, request, subgraph }) =>
          summaryByClient(await subgraph.entries(args, request)),
      }),
      schema.query("tt_teamReport", {
        args: { ...drive, from: ph.String(), to: ph.String() },
        type: listOf(TimetrackingMemberSummary),
        resolve: async ({ args, request, subgraph }) => {
          const [entries, workspace] = await Promise.all([
            subgraph.entries(args, request),
            subgraph.workspace(args.driveId, request),
          ]);
          return summaryByMember(
            entries,
            new Map(
              workspace?.members.map((member) => [
                (member.address ?? "").toLowerCase(),
                member.name,
              ]),
            ),
          );
        },
      }),
      schema.query("tt_workspaceMembers", {
        args: drive,
        type: listOf(TimetrackingWorkspaceMember),
        resolve: async ({ args, request, subgraph }) => {
          const workspace = await subgraph.workspace(args.driveId, request);
          return (workspace?.members ?? []).map((member) => ({
            ...member,
            localId: member.id,
          }));
        },
      }),
      schema.query("tt_workspaceProjects", {
        args: drive,
        type: listOf(TimetrackingWorkspaceProject),
        resolve: async ({ args, request, subgraph }) => {
          const workspace = await subgraph.workspace(args.driveId, request);
          return (workspace?.projects ?? []).map((project) => ({
            ...project,
            localId: project.id,
            clientName: workspace?.clients.find(
              (client) => client.id === project.clientId,
            )?.name,
          }));
        },
      }),
      schema.query("tt_workspaceClients", {
        args: drive,
        type: listOf(TimetrackingWorkspaceClient),
        resolve: async ({ args, request, subgraph }) => {
          const workspace = await subgraph.workspace(args.driveId, request);
          return (workspace?.clients ?? []).map((client) => ({
            ...client,
            localId: client.id,
          }));
        },
      }),
    ];
  }
}
