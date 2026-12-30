import type { Action } from "document-model";
import { Timesheet, type TimeEntry } from "document-models/timesheet";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createLiveDrive } from "./live-drive.js";
import { serverDriveSource } from "./server.js";

const { startTimer, stopTimer, addEntry, setTimeZone } = Timesheet.actions;
const AT = "2026-01-01T09:00:00.000Z";
const LATER = "2026-01-01T10:00:00.000Z";
const what = { description: "", projectId: null, billable: true, tags: [] };
const start = (id: string) => startTimer({ id, start: AT, ...what });
const entry = (id: string): TimeEntry => ({ id, start: AT, end: AT, ...what });

/** What the Switchboard has: the sheet, and every change made to it. */
let sheet: ReturnType<typeof Timesheet.utils.createDocument>;
let mayWrite: boolean;
/** Every request, by its name. */
let asked: string[];
/** The changes that came, and from which revision on they were asked back. */
let sent: { actions: Action[]; sinceRevision: number }[];

const change = (action: Action) => {
  sheet = Timesheet.reducer(
    sheet,
    action as Parameters<typeof Timesheet.reducer>[1],
  );
};
const operations = () => sheet.operations.global ?? [];

const stored = (id: string) => ({
  id,
  name: id,
  slug: id,
  documentType:
    id === "drive" ? "powerhouse/document-drive" : "powerhouse/timesheet",
  createdAtUtcIso: AT,
  lastModifiedAtUtcIso: AT,
  revisionsList: [
    { scope: "global", revision: id === "drive" ? 1 : operations().length },
  ],
  state:
    id === "drive"
      ? { global: { nodes: [{ id: "sheet", name: "sheet", kind: "file" }] } }
      : sheet.state,
});

interface Variables extends Record<string, unknown> {
  actions: Action[];
  sinceRevision: number;
}

/** Answers as a Switchboard does. */
function reply(name: string, variables: Variables) {
  if (name === "MutateDocumentWithOperations") {
    if (!mayWrite)
      return { errors: [{ message: "Forbidden: insufficient permissions" }] };
    const { actions, sinceRevision } = variables;
    sent.push({ actions, sinceRevision });
    actions.forEach(change);
    const items = operations().filter(({ index }) => index >= sinceRevision);
    const document = { ...stored("sheet"), operations: { items } };
    return { data: { mutateDocument: document } };
  }
  if (name === "GetDocumentOperations") {
    const page = { items: operations(), hasNextPage: false };
    return { data: { documentOperations: page } };
  }
  const read = (id: unknown) => ({
    document: stored(id as string),
    childIds: [],
  });
  if (name === "GetDocument")
    return { data: { document: read(variables.idOrSlug) } };
  const ids = Object.entries(variables).filter(([key]) => /^i/.test(key));
  return {
    data: Object.fromEntries(ids.map(([, id], i) => [`d${i}`, read(id)])),
  };
}

let count = 0;
let source: ReturnType<typeof serverDriveSource>;
const open = async () => {
  const live = createLiveDrive("drive", source);
  await live.refresh();
  asked = [];
  return live;
};

beforeEach(() => {
  sheet = Timesheet.utils.createDocument();
  mayWrite = true;
  asked = [];
  sent = [];
  vi.stubGlobal("fetch", (_: unknown, init: RequestInit) => {
    const { query, variables } = JSON.parse(init.body as string) as {
      query: string;
      variables: Variables;
    };
    const name = /(?:query|mutation) (\w+)/.exec(query)![1]!;
    asked.push(name);
    return Promise.resolve(
      new Response(JSON.stringify(reply(name, variables)), {
        headers: { "content-type": "application/json" },
      }),
    );
  });
  // A client per server is kept for the page, with the fetch it was made with.
  source = serverDriveSource(`https://sb${count++}.example.org`, "drive");
});
afterEach(() => vi.unstubAllGlobals());

const CHANGE = "MutateDocumentWithOperations";

it("sends a change in one request, without downloading the sheet first", async () => {
  const live = await open();
  await live.write("sheet", [start("t")]);
  await live.write("sheet", [stopTimer({ end: LATER })]);
  expect(asked).toEqual([CHANGE, CHANGE]);
  expect(sent.map(({ sinceRevision }) => sinceRevision)).toEqual([0, 1]);
  const { state } = live.getSnapshot().byId.get("sheet")!;
  expect(state).toEqual(sheet.state);
});

it("reads a sheet first that it doesn’t have yet", async () => {
  await source.execute("sheet", [start("t")]);
  expect(asked).toEqual(["GetDocument", CHANGE]);
});

it("still asks the server when it reads again after a change", async () => {
  const live = await open();
  await live.write("sheet", [start("t")]);
  change(stopTimer({ end: LATER }));
  asked = [];
  await live.refresh();
  expect(asked).not.toEqual([]);
  const { state } = live.getSnapshot().byId.get("sheet")!;
  expect(state).toEqual(sheet.state);
});

it("changes a sheet that went on elsewhere, with every change signed", async () => {
  const signAction = vi.fn(() => Promise.resolve(["1", "key", "", "", "sig"]));
  const user = { address: "0x1", networkId: "eip155", chainId: 1 };
  const signer = { user, app: { name: "app", key: "key" }, signAction };
  const renown = { user, signer, getBearerToken: () => Promise.resolve("") };
  vi.stubGlobal("window", { ph: { renown } });
  const live = await open();
  await live.write("sheet", [setTimeZone({ timeZone: "Europe/Berlin" })]);
  change(start("theirs"));
  asked = [];
  await live.write("sheet", [stopTimer({ end: LATER }), start("mine")]);
  expect(asked).toEqual([CHANGE]);
  expect(signAction).toHaveBeenCalledTimes(3);
  expect(sheet.state.global.entries.map(({ id }) => id)).toEqual(["theirs"]);
  expect(sheet.state.global.running?.id).toBe("mine");
});

it("tells a refusal, however much happened elsewhere meanwhile", async () => {
  const live = await open();
  for (let i = 0; i < 150; i++) change(addEntry(entry(`e${i}`)));
  change(start("theirs"));
  await expect(live.write("sheet", [start("mine")])).rejects.toThrow(
    "A timer is already running",
  );
  const { state } = live.getSnapshot().byId.get("sheet")!;
  expect(state).toEqual(sheet.state);
});

it("tells a refusal when the server was set back behind the copy", async () => {
  for (let i = 0; i < 5; i++) change(addEntry(entry(`e${i}`)));
  const live = await open();
  sheet = Timesheet.utils.createDocument();
  await expect(
    live.write("sheet", [stopTimer({ end: LATER })]),
  ).rejects.toThrow("No timer is running");
  expect(operations()).toHaveLength(1);
});

it("changes nothing for somebody who may not write any more", async () => {
  const live = await open();
  const before = live.getSnapshot().byId.get("sheet");
  mayWrite = false;
  await expect(live.write("sheet", [start("t")])).rejects.toThrow(/Forbidden/);
  expect(live.getSnapshot().byId.get("sheet")).toBe(before);
});
