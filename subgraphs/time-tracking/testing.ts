/**
 * A real reactor in the test process, with this package's models, its API and
 * its webhooks on it. Who may open a drive is a list here; what they may do in
 * the app is decided by the real roles.
 */
import { ReactorBuilder, ReactorClientBuilder } from "@powerhousedao/reactor";
import { createSchema, type SubgraphArgs } from "@powerhousedao/reactor-api";
import type { IProcessorHostModule } from "@powerhousedao/reactor-browser";
import { driveDocumentModelModule } from "@powerhousedao/shared/document-drive";
import { createTestRelationalDb } from "@powerhousedao/shared/processors/testing";
import {
  MemoryKeyStorage,
  RenownCryptoBuilder,
  RenownCryptoSigner,
} from "@renown/sdk/node";
import type { Action } from "document-model";
import type * as GraphQL from "graphql";
import { createRequire } from "node:module";
import { documentModels } from "../../document-models/document-models.js";
import {
  Timesheet,
  type TimeEntry,
} from "../../document-models/timesheet/index.js";
import { TimetrackingWorkspace } from "../../document-models/timetracking-workspace/index.js";
import type { Look } from "./bots/look.js";
import { TimeTrackingSubgraph } from "./index.js";

/** The copy that built the schema. Vitest gives `import` another one. */
const { getNamedType, graphql, isObjectType } = createRequire(import.meta.url)(
  "graphql",
) as typeof GraphQL;

export const OLIVE = `0x${"a1".repeat(20)}`;
export const BEN = `0x${"b2".repeat(20)}`;
export const CORA = `0x${"c3".repeat(20)}`;
/** Signed in, and not in the team. */
export const STRANGER = `0x${"d4".repeat(20)}`;

export const PROJECT = "website";

const setup = TimetrackingWorkspace.actions;
const sheet = Timesheet.actions;

export type Bench = Awaited<ReturnType<typeof createBench>>;

export async function createBench() {
  const keys = await new RenownCryptoBuilder()
    .withKeyPairStorage(new MemoryKeyStorage())
    .build();
  const { client, reactorModule } = await new ReactorClientBuilder()
    .withReactorBuilder(
      new ReactorBuilder().withDocumentModelSources([
        driveDocumentModelModule,
        ...documentModels,
      ]),
    )
    .withSigner(new RenownCryptoSigner(keys, "switchboard"))
    .buildModule();
  const { reactor, documentIndexer, documentView, processorManager } =
    reactorModule!;
  /** Who may open the drive, and which of them may only look. */
  const guests = new Set([OLIVE, BEN, CORA]);
  const onlookers = new Set<string>();
  const isGuest = (_: unknown, address?: string) =>
    Promise.resolve(!!address && guests.has(address));
  const mayWrite = async (_: unknown, address?: string) =>
    (await isGuest(_, address)) && !onlookers.has(address!);
  const subgraph = new TimeTrackingSubgraph({
    graphqlManager: {},
    readClient: client.read,
    reactorClient: client,
    http: {},
    authorizationService: {
      config: {
        policy: "DOCUMENT_PERMISSIONS",
        admins: [],
        defaultProtection: true,
      },
      isSupremeAdmin: () => false,
      canCreate: () => true,
      canRead: isGuest,
      canWrite: mayWrite,
      canManage: isGuest,
      canMutate: (id: unknown, _: string, address?: string) =>
        mayWrite(id, address),
    },
  } as unknown as SubgraphArgs);
  await subgraph.onSetup();
  const schema = createSchema([], subgraph.resolvers, subgraph.typeDefs);

  const select = (type: GraphQL.GraphQLOutputType): string => {
    const named = getNamedType(type);
    if (!isObjectType(named)) return "";
    const fields = Object.values(named.getFields());
    return `{ ${fields.map((f) => `${f.name} ${select(f.type)}`).join(" ")} }`;
  };

  /** Answers a whole query as the Switchboard does. */
  async function ask(
    source: string,
    variableValues: Record<string, unknown>,
    caller?: string,
  ): Promise<Record<string, unknown>> {
    const { read, write } = client;
    const { data, errors } = await graphql({
      schema,
      source,
      variableValues,
      contextValue: {
        headers: {},
        user: caller && {
          address: caller,
          chainId: 1,
          networkId: "eip155",
          appKey: "did:key:test",
        },
        clients: /^\s*mutation\b/.test(source) ? { read, write } : { read },
      },
    });
    if (errors) throw errors[0]!;
    return data!;
  }

  /** Calls one query or mutation and asks for all that it answers. */
  async function run<T>(
    name: string,
    args: Record<string, unknown>,
    caller?: string,
  ): Promise<T> {
    const mutation = schema.getMutationType()?.getFields()[name];
    const field = mutation ?? schema.getQueryType()!.getFields()[name]!;
    const used = field.args.filter((arg) => arg.name in args);
    const data = await ask(
      `${mutation ? "mutation" : "query"} (${used.map((arg) => `$${arg.name}: ${String(arg.type)}`).join(", ")}) {
        ${name}(${used.map((arg) => `${arg.name}: $${arg.name}`).join(", ")}) ${select(field.type)}
      }`,
      args,
      caller,
    );
    return data[name] as T;
  }

  async function write(id: string, ...actions: Action[]) {
    const { job } = await (
      await client.write.execute(id, "main", actions)
    ).readable;
    const refused = job.result?.actions.find((one) => one.kind !== "applied");
    if (refused) throw new Error(JSON.stringify(refused));
  }

  async function add(driveId: string, type: string, name: string) {
    const document = await client.read.newDocument(type, { name });
    const added = await client.write.drives.addFile(driveId, document);
    await added.readable;
    return added.documentId;
  }

  /** A drive with a space: Olive runs it, Ben and Cora work in it. */
  async function space() {
    const drive = await client.write.drives.create({
      global: { name: "Studio" },
    });
    await drive.readable;
    const driveId = drive.documentId;
    const id = await add(
      driveId,
      TimetrackingWorkspace.documentModel.global.id,
      "Studio",
    );
    await write(
      id,
      setup.setWorkspaceName({ name: "Studio" }),
      setup.setCurrency({ currency: "EUR" }),
      ...(
        [
          ["m1", "Olive Stone", OLIVE, "ADMIN"],
          ["m2", "Ben Hill", BEN, "MEMBER"],
          ["m3", "Cora Lake", CORA, "MEMBER"],
        ] as const
      ).flatMap(([memberId, name, address, role]) => [
        setup.addMember({ id: memberId, name, address, role }),
        setup.updateMember({ id: memberId, status: "ACTIVE" }),
      ]),
      setup.addClient({ id: "aurora", name: "Aurora" }),
      setup.addProject({
        id: PROJECT,
        name: "Website",
        clientId: "aurora",
        color: "#c2410c",
        billable: true,
        hourlyRate: 100,
      }),
      setup.addProject({
        id: "inside",
        name: "Inside",
        color: "#0e7490",
        billable: false,
      }),
    );
    return { driveId, workspaceId: id };
  }

  /** Somebody's sheet, with entries on the days that are given. */
  async function sheetFor(
    driveId: string,
    owner: string,
    entries: (Partial<TimeEntry> & Pick<TimeEntry, "id" | "start" | "end">)[],
    timeZone = "Europe/Berlin",
  ) {
    const id = await add(
      driveId,
      Timesheet.documentModel.global.id,
      "Timesheet",
    );
    await write(
      id,
      sheet.setOwner({ ownerAddress: owner }),
      sheet.setTimeZone({ timeZone }),
      ...entries.map((entry) =>
        sheet.addEntry({
          description: "Design",
          projectId: PROJECT,
          billable: true,
          tags: [],
          ...entry,
        }),
      ),
    );
    return id;
  }

  return {
    ask,
    run,
    write,
    guests,
    onlookers,
    space,
    sheetFor,
    seen: (driveId: string, caller?: string) =>
      run<(Look & { rights: object }) | null>("tt_space", { driveId }, caller),
    /** What processors are started with. */
    processorModule: {
      relationalDb: createTestRelationalDb(),
      getReadModel: (name: string) =>
        name === "document-view" ? documentView : documentIndexer,
    } as unknown as IProcessorHostModule,
    processorManager,
    stop: () => reactor.kill().completed,
  };
}
