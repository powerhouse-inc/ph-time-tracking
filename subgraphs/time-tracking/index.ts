import {
  Subgraph,
  type CanonicalDocumentId,
  type SchemaBuilder,
  type SubgraphSchemaEntry,
} from "@powerhousedao/reactor-api";
import { hostScalars, ph } from "document-model";
import type { WorkspaceState } from "../../document-models/timetracking-workspace/index.js";
import { sameAddress } from "../../editors/time-tracking/lib/address.js";
import { decideAccessBy } from "../../processors/webhooks/access.js";
import { offerToBots } from "./bots/index.js";
import { changeEntries } from "./change-entries.js";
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
import { spaceIn, type Request } from "./space.js";
import {
  summaryByClient,
  summaryByDay,
  summaryByMember,
  summaryByProject,
  timeEntries,
  type Range,
} from "./time.js";
import { webhookEntries } from "./webhook-entries.js";

interface TimeArgs extends Range {
  driveId: string;
  ownerAddress?: string | null;
}

const listOf = <T extends Parameters<typeof ph.ref>[0]>(type: T) =>
  ph.list(ph.ref(type, { required: true }), { required: true });

/** What work is worth is for those who manage the space. */
const withoutRates = (workspace: WorkspaceState): WorkspaceState => ({
  ...workspace,
  projects: workspace.projects.map((one) => ({ ...one, hourlyRate: null })),
});

/**
 * The time in a drive for tools outside Connect. Every answer is read from the
 * documents themselves: only from those the caller may read, and only what
 * their role in the team lets them see.
 */
export class TimeTrackingSubgraph extends Subgraph {
  static override readonly subgraphName = "time-tracking";

  override async onSetup(): Promise<void> {
    const { authorizationService } = this;
    // Both are only asked with a drive's own id, never its short name.
    decideAccessBy({
      mayOpen: (driveId, address) =>
        authorizationService.canRead(driveId as CanonicalDocumentId, address),
      mayWrite: (driveId, address) =>
        authorizationService.canWrite(driveId as CanonicalDocumentId, address),
    });
    offerToBots();
  }

  private async workspace(driveId: string, request: Request) {
    return (await spaceIn(this, driveId, request))?.workspace;
  }

  private async entries(
    { driveId, ownerAddress, from, to }: TimeArgs,
    request: Request,
  ) {
    const space = await spaceIn(this, driveId, request);
    const sheets = space?.sheets.filter(
      ({ state }) =>
        !ownerAddress || sameAddress(state.ownerAddress, ownerAddress),
    );
    return timeEntries(sheets ?? [], space?.workspace ?? null, { from, to });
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
      schema.query("tt_space", {
        description:
          "The space as the caller sees it: its setup and the timesheets they may see, in full.",
        args: drive,
        type: hostScalars.JSONObject({}),
        resolve: async ({ args, request, subgraph }) => {
          const space = await spaceIn(subgraph, args.driveId, request);
          if (!space) return null;
          const { rights, workspace, sheets } = space;
          return {
            rights,
            workspace: {
              ...(rights.manages ? workspace : withoutRates(workspace)),
              id: space.workspaceId,
              currency: workspace.currency ?? "USD",
            },
            sheets: sheets.map(({ id, state }) => ({ id, ...state })),
          };
        },
      }),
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
      ...changeEntries(schema),
      ...webhookEntries(schema),
    ];
  }
}
