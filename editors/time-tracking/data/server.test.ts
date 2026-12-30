import { parse } from "graphql";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createLiveDrive } from "./live-drive.js";

type Heard = {
  type: string;
  documents: { header: { id: string; revision?: Record<string, number> } }[];
  context?: { parentId?: string; childId?: string };
};
const { line } = vi.hoisted(() => ({
  line: {} as {
    say: (change: Heard) => void;
    up: () => void;
    stop: () => void;
  },
}));
vi.mock("../from-server.js", () => ({
  hear: (_: string, say: typeof line.say, up: () => void) => {
    const stop = vi.fn();
    Object.assign(line, { say, up, stop });
    return stop;
  },
}));
const { serverDriveSource, startLiveFeed } = await import("./server.js");

/** What the Switchboard has: how far each document has come. */
let there: Map<string, number>;
let refused: Set<string>;
/** Every request, by what it asks and for how many documents. */
let asked: string[];

const isDrive = (id: string) => id === `drive`;
const file = (id: string) => ({ id, name: id, kind: `file` });
const stored = (id: string) => ({
  id,
  name: id,
  slug: id,
  documentType: isDrive(id)
    ? `powerhouse/document-drive`
    : `powerhouse/timesheet`,
  createdAtUtcIso: `2026-01-01T00:00:00.000Z`,
  lastModifiedAtUtcIso: `2026-01-01T00:00:00.000Z`,
  revisionsList: [{ scope: `global`, revision: there.get(id) }],
  state: {
    global: isDrive(id)
      ? { nodes: [...there.keys()].filter((one) => !isDrive(one)).map(file) }
      : { entries: [] },
  },
});

/**
 * Answers as a Switchboard does: a query it can't read gets a 400, and a
 * document it refuses leaves its place empty.
 */
function answer(_: unknown, init: RequestInit) {
  const { query, variables } = JSON.parse(init.body as string) as {
    query: string;
    variables: Record<string, string>;
  };
  try {
    parse(query);
  } catch (error) {
    const errors = [{ message: (error as Error).message }];
    return Promise.resolve(
      new Response(JSON.stringify({ errors }), { status: 400 }),
    );
  }
  const name = /(?:query|mutation) (\w+)/.exec(query)![1]!;
  const ids = Object.entries(variables).filter(([key]) => /^i/.test(key));
  asked.push(`${name} ${ids.length}`);
  const errors: object[] = [];
  const read = (id: string) => {
    if (there.has(id) && !refused.has(id))
      return { document: stored(id), childIds: [] };
    errors.push({ message: `Forbidden: insufficient permissions` });
    return null;
  };
  const data = /^GetDocument$/.test(name)
    ? { document: read(variables.idOrSlug!) }
    : Object.fromEntries(ids.map(([, id], i) => [`d${i}`, read(id)]));
  const body = { data, ...(errors.length > 0 && { errors }) };
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      headers: { [`content-type`]: `application/json` },
    }),
  );
}

let source: ReturnType<typeof serverDriveSource>;
const open = async () => {
  const live = createLiveDrive(`drive`, source);
  await live.refresh();
  return live;
};

let count = 0;
beforeEach(() => {
  const sheets = Array.from({ length: 120 }, (_, i) => [`s${i}`, 1] as const);
  there = new Map([[`drive`, 1], ...sheets]);
  refused = new Set();
  asked = [];
  vi.stubGlobal(`fetch`, vi.fn(answer));
  // A client per server is kept for the page, with the fetch it was made with.
  source = serverDriveSource(`https://sb${count++}.example.org`, `drive`);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("opens a drive of 120 sheets in four requests, one of them for its list", async () => {
  const live = await open();
  expect(live.getSnapshot().documents).toHaveLength(120);
  expect(asked).toEqual([
    `GetDocument 1`,
    `GetDocuments 50`,
    `GetDocuments 50`,
    `GetDocuments 20`,
  ]);
});

it("leaves out a sheet that is refused, without asking for each one", async () => {
  refused.add(`s7`);
  const live = await open();
  expect(live.getSnapshot().documents).toHaveLength(119);
  expect(asked.length).toBeLessThanOrEqual(10);
  asked = [];
  await live.refresh();
  expect(asked).toEqual([`Revisions 50`, `Revisions 50`, `Revisions 21`]);
});

it("after a gap asks how far the sheets are, and loads the changed ones", async () => {
  const live = await open();
  asked = [];
  there.set(`s3`, 4);
  await live.refresh();
  expect(asked).toEqual([
    `Revisions 50`,
    `Revisions 50`,
    `Revisions 21`,
    `GetDocuments 1`,
  ]);
  expect(live.has(`s3`, { global: 4 })).toBe(true);
});

it("says that the server doesn’t answer, and keeps what was loaded", async () => {
  const live = await open();
  vi.mocked(fetch).mockRejectedValue(new TypeError(`Failed to fetch`));
  await live.refresh();
  const { error, documents } = live.getSnapshot();
  expect(error).toMatch(/could not be reached/);
  expect(documents).toHaveLength(120);
});

/** Told over the live connection. */
const told = (id: string, revision: number): Heard => ({
  type: `updated`,
  documents: [{ header: { id, revision: { global: revision } } }],
});

it("reads what others changed, together, and nothing it has or that isn’t its own", async () => {
  const live = await open();
  vi.useFakeTimers();
  const up = vi.fn();
  const stop = startLiveFeed(`https://sb`, `drive`, live, up, source);
  line.up();
  expect(up).toHaveBeenCalledTimes(1);
  asked = [];
  line.say(told(`s1`, 1));
  line.say(told(`elsewhere`, 9));
  await vi.advanceTimersByTimeAsync(1_000);
  expect(asked).toEqual([]);

  there.set(`s1`, 3).set(`s2`, 2);
  line.say(told(`s1`, 2));
  line.say(told(`s1`, 3));
  line.say(told(`s2`, 2));
  await vi.advanceTimersByTimeAsync(1_000);
  expect(asked).toEqual([`GetDocuments 2`]);
  expect(live.has(`s1`, { global: 3 })).toBe(true);

  stop();
  expect(line.stop).toHaveBeenCalled();
});

it("shows a sheet that was added or deleted elsewhere", async () => {
  const live = await open();
  vi.useFakeTimers();
  startLiveFeed(`https://sb`, `drive`, live, () => undefined, source);
  asked = [];
  there.set(`new`, 1).set(`drive`, 2);
  line.say({
    type: `child_added`,
    documents: [],
    context: { parentId: `drive`, childId: `new` },
  });
  await vi.advanceTimersByTimeAsync(1_000);
  expect(asked).toEqual([`GetDocuments 1`, `GetDocuments 1`]);
  expect(live.getSnapshot().byId.has(`new`)).toBe(true);
  line.say({ ...told(`new`, 1), type: `deleted` });
  expect(live.getSnapshot().byId.has(`new`)).toBe(false);
});
