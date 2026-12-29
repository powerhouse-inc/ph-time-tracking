import {
  AuthenticationRequiredError,
  AuthorizationPolicy,
  Subgraph,
  type SchemaBuilder,
  type ScopedRouteHandle,
  type SubgraphSchemaEntry,
} from "@powerhousedao/reactor-api";
import { ph } from "document-model";
import { GraphQLError } from "graphql";
import { Timesheet } from "../../document-models/timesheet/index.js";
import { TimetrackingWorkspace } from "../../document-models/timetracking-workspace/index.js";
import {
  OperationsWalletTransfer,
  TimetrackingClientSummary,
  TimetrackingDaySummary,
  TimetrackingEntry,
  TimetrackingMemberSummary,
  TimetrackingProjectSummary,
  TimetrackingWorkspaceClient,
  TimetrackingWorkspaceMember,
  TimetrackingWorkspaceProject,
} from "./schema.js";
import { openSurveys } from "./surveys.js";
import {
  summaryByClient,
  summaryByDay,
  summaryByMember,
  summaryByProject,
  timeEntries,
  type Range,
} from "./time.js";
import { walletTransfers } from "./wallets.js";

type Request = Parameters<Subgraph["assertCanRead"]>[1];
interface TimeArgs extends Range {
  driveId: string;
  ownerAddress?: string | null;
}

/** As many documents of one kind as one question reads. */
const MOST_DOCUMENTS = 1000;

/**
 * The hours of a drive for tools outside Connect, and the public survey pages.
 * Every answer is read from the documents themselves, and only from those the
 * caller may read.
 */
export class OperationsApiSubgraph extends Subgraph {
  static override readonly subgraphName = "operations-api";

  private routes: ScopedRouteHandle[] = [];

  override async onSetup(): Promise<void> {
    await super.onSetup();
    this.routes = openSurveys(this.http, {
      read: this.readClient,
      write: this.reactorClient.write,
    });
  }

  override async onDisconnect(): Promise<void> {
    for (const route of this.routes.splice(0)) route.dispose();
    await super.onDisconnect();
  }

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
    schema: SchemaBuilder<OperationsApiSubgraph>,
  ): readonly SubgraphSchemaEntry<OperationsApiSubgraph>[] {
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
        type: ph.list(ph.ref(TimetrackingEntry, { required: true }), {
          required: true,
        }),
        resolve: ({ args, request, subgraph }) =>
          subgraph.entries(args, request),
      }),
      schema.query("tt_summaryByDay", {
        args: time,
        type: ph.list(ph.ref(TimetrackingDaySummary, { required: true }), {
          required: true,
        }),
        resolve: async ({ args, request, subgraph }) =>
          summaryByDay(await subgraph.entries(args, request)),
      }),
      schema.query("tt_summaryByProject", {
        args: time,
        type: ph.list(ph.ref(TimetrackingProjectSummary, { required: true }), {
          required: true,
        }),
        resolve: async ({ args, request, subgraph }) =>
          summaryByProject(await subgraph.entries(args, request)),
      }),
      schema.query("tt_summaryByClient", {
        args: time,
        type: ph.list(ph.ref(TimetrackingClientSummary, { required: true }), {
          required: true,
        }),
        resolve: async ({ args, request, subgraph }) =>
          summaryByClient(await subgraph.entries(args, request)),
      }),
      schema.query("tt_teamReport", {
        args: { ...drive, from: ph.String(), to: ph.String() },
        type: ph.list(ph.ref(TimetrackingMemberSummary, { required: true }), {
          required: true,
        }),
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
        type: ph.list(ph.ref(TimetrackingWorkspaceMember, { required: true }), {
          required: true,
        }),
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
        type: ph.list(
          ph.ref(TimetrackingWorkspaceProject, { required: true }),
          { required: true },
        ),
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
        type: ph.list(ph.ref(TimetrackingWorkspaceClient, { required: true }), {
          required: true,
        }),
        resolve: async ({ args, request, subgraph }) => {
          const workspace = await subgraph.workspace(args.driveId, request);
          return (workspace?.clients ?? []).map((client) => ({
            ...client,
            localId: client.id,
          }));
        },
      }),
      schema.query("operationsWalletTransfers", {
        description:
          "The transfers of an Ethereum wallet, for the finance reports. The server needs ALCHEMY_API_KEY.",
        args: {
          address: ph.String({ required: true }),
          fromBlock: ph.Int(),
        },
        type: ph.list(ph.ref(OperationsWalletTransfer, { required: true }), {
          required: true,
        }),
        resolve: ({ args, request, subgraph }) => {
          const { policy } = subgraph.authorizationService.config;
          if (policy !== AuthorizationPolicy.OPEN && !request.user)
            throw new AuthenticationRequiredError("to read wallets");
          const key = process.env.ALCHEMY_API_KEY;
          if (!key)
            throw new GraphQLError(
              "Reading wallets isn't set up on this server: its administrator adds ALCHEMY_API_KEY. You can add transactions by hand.",
              { extensions: { code: "WALLETS_NOT_SET_UP" } },
            );
          if (!/^0x[0-9a-f]{40}$/i.test(args.address))
            throw new GraphQLError("That isn't an Ethereum address.", {
              extensions: { code: "BAD_USER_INPUT" },
            });
          return walletTransfers(
            args.address,
            Math.max(args.fromBlock ?? 0, 0),
            {
              key,
            },
          );
        },
      }),
    ];
  }
}
