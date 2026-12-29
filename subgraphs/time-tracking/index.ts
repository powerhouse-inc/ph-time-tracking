import {
  Subgraph,
  type CanonicalDocumentId,
  type SchemaBuilder,
  type SubgraphSchemaEntry,
} from "@powerhousedao/reactor-api";
import { hostScalars, ph } from "document-model";
import type { WorkspaceState } from "../../document-models/timetracking-workspace/index.js";
import type { Row } from "../../editors/time-tracking/lib/report.js";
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
import { spaceIn, type Request, type Space } from "./space.js";
import {
  byClient,
  byDay,
  byPerson,
  byProject,
  entryOf,
  rowsIn,
  type Asked,
} from "./time.js";
import { webhookEntries } from "./webhook-entries.js";

interface Call<A> {
  args: A;
  request: Request;
  subgraph: TimeTrackingSubgraph;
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
    /** Answers from the space as the caller sees it; empty where there is none. */
    const inSpace =
      <A extends { driveId: string }, T>(
        answer: (space: Space, args: A) => T[],
      ) =>
      async ({ args, request, subgraph }: Call<A>): Promise<T[]> => {
        const space = await spaceIn(subgraph, args.driveId, request);
        return space ? answer(space, args) : [];
      };
    /** The same for an answer about time. */
    const ofTime = <T>(answer: (rows: Row[], space: Space) => T[]) =>
      inSpace((space, args: Asked & { driveId: string }) =>
        answer(rowsIn(space, args), space),
      );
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
        resolve: ofTime((rows) => rows.map(entryOf)),
      }),
      schema.query("tt_summaryByDay", {
        args: time,
        type: listOf(TimetrackingDaySummary),
        resolve: ofTime(byDay),
      }),
      schema.query("tt_summaryByProject", {
        args: time,
        type: listOf(TimetrackingProjectSummary),
        resolve: ofTime(byProject),
      }),
      schema.query("tt_summaryByClient", {
        args: time,
        type: listOf(TimetrackingClientSummary),
        resolve: ofTime(byClient),
      }),
      schema.query("tt_teamReport", {
        args: { ...drive, from: ph.String(), to: ph.String() },
        type: listOf(TimetrackingMemberSummary),
        resolve: ofTime((rows, { workspace }) => byPerson(rows, workspace)),
      }),
      schema.query("tt_workspaceMembers", {
        args: drive,
        type: listOf(TimetrackingWorkspaceMember),
        resolve: inSpace(({ workspace }) =>
          workspace.members.map((member) => ({
            ...member,
            localId: member.id,
          })),
        ),
      }),
      schema.query("tt_workspaceProjects", {
        args: drive,
        type: listOf(TimetrackingWorkspaceProject),
        resolve: inSpace(({ workspace: { projects, clients } }) =>
          projects.map((project) => ({
            ...project,
            localId: project.id,
            clientName: clients.find((one) => one.id === project.clientId)
              ?.name,
          })),
        ),
      }),
      schema.query("tt_workspaceClients", {
        args: drive,
        type: listOf(TimetrackingWorkspaceClient),
        resolve: inSpace(({ workspace }) =>
          workspace.clients.map((client) => ({
            ...client,
            localId: client.id,
          })),
        ),
      }),
      ...changeEntries(schema),
      ...webhookEntries(schema),
    ];
  }
}
