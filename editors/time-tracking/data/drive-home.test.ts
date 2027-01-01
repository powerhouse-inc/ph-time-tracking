import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { homeOf } from "./drive-home.js";

type Directory = Parameters<typeof homeOf>[0];

const { store } = vi.hoisted(() => ({ store: {} as Record<string, unknown> }));
vi.mock("@powerhousedao/reactor-browser", () => ({
  DriveCollectionId: { forDrive: (driveId: string) => ({ driveId }) },
  DocumentCache: class {},
  GraphQLReactorClient: class {},
  getPHStore: () => store,
  setDrives: () => undefined,
  subscribeToPHValue: () => () => undefined,
}));
const { serveFromServer } = await import("../from-server.js");

const url = "https://sb.example.org/graphql/r";
const remote = {
  meta: {
    name: `office`,
    collectionId: { driveId: `office` },
    channelConfig: { parameters: { url } },
    filter: { documentId: [] as string[], scope: [], branch: `main` },
    options: {},
  },
  channel: { outbox: { items: [] } },
};

let remotes: (typeof remote)[];
/** Connect’s directory: it finds a synced drive by its remote. */
const directory = {
  locate: vi.fn((id: string) =>
    Promise.resolve(
      remotes.some(({ meta }) => meta.collectionId.driveId === id)
        ? { base: `https://sb.example.org` }
        : undefined,
    ),
  ),
} as unknown as Directory;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(`document`, new EventTarget());
  vi.stubGlobal(`window`, new EventTarget());
  remotes = [remote];
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("waits for a drive that is just taken off the sync, and never opens its old copy", async () => {
  const pause = () => new Promise((resolve) => setTimeout(resolve, 700));
  const syncManager = {
    list: () => remotes,
    triggerPull: () => undefined,
    remove: () => {
      remotes = [];
      return pause();
    },
    add: async (...[name, , , filter]: [string, never, never, never]) => {
      await pause();
      remotes = [{ ...remote, meta: { ...remote.meta, name, filter } }];
    },
  };
  const meta = { preferredEditor: `ph-time-tracking` };
  Object.assign(store, {
    reactorClientModule: {
      client: {},
      reactorModule: { syncModule: { syncManager } },
    },
    drives: [{ header: { id: `office`, meta } }],
  });
  serveFromServer(`ph-time-tracking`);
  expect(remotes).toEqual([]);

  let home: unknown;
  void homeOf(directory, `office`).then((found) => (home = found));
  await vi.advanceTimersByTimeAsync(1_000);
  expect(home).toBeUndefined();
  await vi.advanceTimersByTimeAsync(1_000);
  expect(home).toEqual({ kind: `server`, base: `https://sb.example.org` });
});

it("opens a drive that is only in this browser without waiting", async () => {
  let home: unknown;
  void homeOf(directory, `private`).then((found) => (home = found));
  await vi.advanceTimersByTimeAsync(0);
  expect(home).toEqual({ kind: `here` });
});

it("keeps to the server of a drive when the directory has lost it, as after a refused sign-in", async () => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => kept.set(key, value),
  });
  const open = (found: boolean) =>
    homeOf(
      {
        locate: () =>
          Promise.resolve(
            found ? { base: `https://sb.example.org` } : undefined,
          ),
      } as unknown as Directory,
      `team`,
    );
  const home = { kind: `server`, base: `https://sb.example.org` };
  expect(await open(true)).toEqual(home);
  expect(await open(false)).toEqual(home);
});
