import { expect, it } from "vitest";
import { Timesheet } from "document-models/timesheet";
import type { Action } from "document-model";
import { connect } from "../data/connection.js";
import { importTime, timeLog, undoImport } from "./api.js";
import { matchPeople, personKey, planImport, teamOf } from "./import.js";
import type { Sheet, Workspace } from "./read.js";
import type { TogglRow } from "./toggl.js";
import { PROJECT_COLORS } from "./colors.js";

const member = {
  name: "Ada",
  address: "0xA",
  id: "a",
  role: "ADMIN",
  status: "ACTIVE",
  weeklyHours: null,
  did: null,
  avatarUrl: null,
} as const;
const workspace: Workspace = {
  id: "space",
  name: "Studio",
  currency: "USD",
  members: [
    member,
    { ...member, name: "Ben", address: "0xb", id: "b" },
    { ...member, name: "Gone", address: "0xc", id: "c", status: "ARCHIVED" },
  ],
  clients: [{ id: "client", name: "ACME", status: "ARCHIVED" }],
  projects: [
    {
      id: "site",
      name: "Site",
      clientId: "client",
      billable: false,
      status: "ARCHIVED",
      color: PROJECT_COLORS[0][1],
      hourlyRate: null,
      estimatedHours: null,
    },
  ],
};
const row: TogglRow = {
  name: "ada",
  email: "a@example.com",
  client: " Acme ",
  project: "site ",
  start: "2025-01-01T10:00:00.000Z",
  end: "2025-01-01T11:00:00.000Z",
  description: "Design",
  billable: true,
  tags: ["UX ", "ui", "UI"],
  file: "test.csv",
  line: 2,
};
const ben = { ...row, name: "Ben", email: "b@example.com" };
const sheet: Sheet = {
  id: "sheet",
  ownerAddress: "0xA",
  running: null,
  timeZone: null,
  entries: [
    {
      id: "old",
      projectId: "site",
      description: "Design",
      start: "2025-01-01T10:00:00Z",
      end: row.end,
      billable: false,
      tags: ["ux"],
    },
  ],
};
const who = new Map([
  [personKey(row), "0xa"],
  [personKey(ben), "0xb"],
]);
const plan = (rows: TogglRow[], sheets: Sheet[] = []) =>
  planImport(rows, workspace, sheets, who, "batch");

it("matches names for a team and the signed-in person for a single export", () => {
  const team = teamOf(workspace);
  expect(team).toHaveLength(2);
  expect(matchPeople([ben], team, team[0])[0].address).toBe("0xa");
  const unknown = { ...ben, name: "Gone", email: "other" };
  expect(
    matchPeople([row, ben, unknown], team, team[0]).map((p) => p.address),
  ).toEqual(["0xa", "0xb", ""]);
});

it("reuses archived projects by client, tags and instants, without changing existing records", () => {
  const result = plan(
    [
      row,
      ben,
      { ...ben, billable: false },
      { ...row, email: "left", client: "Skip" },
      { ...row, project: "", client: "No link", description: "Alone" },
    ],
    [sheet],
  );
  expect(result).toMatchObject({
    clients: [],
    projects: [],
    duplicates: 2,
    omitted: 1,
  });
  expect(result.entries).toMatchObject([
    {
      owner: { address: "0xb" },
      entry: { tags: ["ux", "ui"], projectId: "site" },
    },
    { owner: { address: "0xa" }, entry: { projectId: null } },
  ]);
  expect(workspace.projects[0].billable).toBe(false);
  expect(JSON.stringify(result)).not.toContain("@example");
});

it("creates only needed clients and projects, spreads colours and resumes from a partial sheet", () => {
  const rows = [
    { ...row, client: "New", billable: false },
    { ...row, client: "new ", description: "More" },
    { ...row, client: "New", project: "Other" },
  ];
  const result = plan(rows);
  expect(result.clients).toHaveLength(1);
  expect(result.projects).toMatchObject([
    {
      name: "site",
      billable: true,
      clientId: result.clients[0].id,
      color: PROJECT_COLORS[1][1],
    },
    { name: "Other", color: PROJECT_COLORS[2][1] },
  ]);
  const saved: Workspace = {
    ...workspace,
    clients: result.clients.map((c) => ({ ...c, status: "ACTIVE" })),
    projects: result.projects.map((p) => ({
      ...p,
      status: "ACTIVE",
      hourlyRate: null,
      estimatedHours: null,
    })),
  };
  for (const count of [1, 3]) {
    const partial = {
      ...sheet,
      entries: result.entries.slice(0, count).map((item) => item.entry),
    };
    const again = planImport(rows, saved, [partial], who, "retry");
    expect(again).toMatchObject({
      clients: [],
      projects: [],
      duplicates: count,
    });
    expect(again.entries).toHaveLength(3 - count);
  }
});

it("knows an entry whose project got another name or client, and a project without its client", () => {
  const moved = { ...row, project: "Old name", client: "" };
  expect(plan([moved], [sheet])).toMatchObject({ entries: [], duplicates: 1 });
  // The same time on two projects is two entries, of which one is there.
  const second = { ...row, project: "Second" };
  expect(plan([row, second]).entries).toHaveLength(2);
  expect(plan([row, second], [sheet]).entries).toMatchObject([
    { project: "Second" },
  ]);
  const result = plan([{ ...row, client: "" }]);
  expect(result.projects).toEqual([]);
  expect(result.entries[0].entry.projectId).toBe("site");
});

it("yields between batches, stops at failure, resumes and undoes only confirmed ids", async () => {
  const rows = Array.from({ length: 501 }, (_, i) => ({
    ...row,
    client: "New",
    description: String(i),
  }));
  const result = plan([...rows, ben]);
  const calls: Action[] = [];
  const existing = Timesheet.reducer(
    Timesheet.utils.createDocument(),
    Timesheet.actions.setOwner({ ownerAddress: "0xa" }),
  );
  let fail = true;
  const close = connect({
    documents: () => Promise.resolve([existing]),
    held: () => [existing],
    create: () => Promise.resolve("new-sheet"),
    write: (_, actions) => {
      calls.push(...actions);
      if (actions[0].type === "ADD_ENTRIES" && fail) {
        if (calls.length === 3)
          void timeLog(
            { address: "0xa", name: "Ada" },
            existing.header.id,
          ).stop();
        else {
          fail = false;
          return Promise.reject(new Error("Offline"));
        }
      }
      return Promise.resolve();
    },
  });
  try {
    const progress: number[] = [];
    const partial = await importTime(result, (step) =>
      progress.push(step.entries),
    );
    expect(partial).toMatchObject({
      entries: 500,
      clients: 1,
      projects: 1,
      error: "We couldn’t finish the import. Please try again.",
    });
    expect(progress).toEqual([0, 0, 500]);
    const done = await importTime(
      result,
      (step) => progress.push(step.entries),
      partial,
    );
    expect(done).toMatchObject({ entries: 502 });
    expect(done.error).toBeUndefined();
    expect(done.batches.map((batch) => batch.ids.length)).toEqual([500, 1, 1]);
    expect(done.batches[2].sheetId).toBe("new-sheet");
    await undoImport(done, () => {});
    expect(calls.map((action) => action.type)).toEqual([
      "ADD_CLIENT",
      "ADD_PROJECT",
      "ADD_ENTRIES",
      "STOP_TIMER",
      "ADD_ENTRIES",
      "ADD_ENTRIES",
      "SET_OWNER",
      "ADD_ENTRIES",
      "DELETE_ENTRIES",
      "DELETE_ENTRIES",
      "DELETE_ENTRIES",
    ]);
    expect(calls.slice(-3).map((action) => action.input)).toEqual(
      done.batches.map(({ ids }) => ({ ids })),
    );
    expect(done.batches.flatMap((b) => b.ids)).toEqual(
      result.entries.map((item) => item.entry.id),
    );
    expect(JSON.stringify(calls)).not.toContain("@example");
  } finally {
    close();
  }
});

it("recognizes a batch that reached the sheet before the reply was lost", async () => {
  let doc = Timesheet.reducer(
    Timesheet.utils.createDocument(),
    Timesheet.actions.setOwner({ ownerAddress: "0xa" }),
  );
  const pending = plan([row]);
  let attempts = 0;
  const close = connect({
    documents: () => Promise.resolve([doc]),
    held: () => [doc],
    create: () => Promise.reject(new Error("Unexpected sheet")),
    write: (_, actions) => {
      if (actions[0].type === "ADD_ENTRIES") {
        attempts++;
        doc = Timesheet.reducer(doc, actions[0]);
        return Promise.reject(new Error("Lost reply"));
      }
      doc = Timesheet.reducer(doc, actions[0]);
      return Promise.resolve();
    },
  });
  try {
    const stopped = await importTime(pending, () => {});
    expect(stopped.error).toBe(
      "We couldn’t finish the import. Please try again.",
    );
    const done = await importTime(pending, () => {}, stopped);
    expect(done.error).toBeUndefined();
    expect(done.entries).toBe(1);
    expect(attempts).toBe(1);
    await undoImport(done, () => {});
    expect(doc.state.global.entries).toEqual([]);
  } finally {
    close();
  }
});

it("finds the existing project even when two clients have the same name", () => {
  const clients = [
    ...workspace.clients,
    { ...workspace.clients[0], id: "second", name: "Acme " },
  ];
  const result = planImport(
    [row],
    { ...workspace, clients },
    [sheet],
    who,
    "again",
  );
  expect(result).toMatchObject({
    projects: [],
    clients: [],
    entries: [],
    duplicates: 1,
  });
});

it("knows an entry by its project first when a like one has another", () => {
  // As the sheet has it, and the same time on another project, in either order.
  const other = { ...row, project: "Garden", client: "" };
  for (const rows of [
    [row, other],
    [other, row],
  ]) {
    const { entries, duplicates } = planImport(
      rows,
      workspace,
      [sheet],
      who,
      "id",
    );
    expect(duplicates).toBe(1);
    expect(entries.map(({ project }) => project)).toEqual(["Garden"]);
  }
});

it("takes back a batch whose answer was lost, and doesn't count it as added", async () => {
  let doc = Timesheet.reducer(
    Timesheet.utils.createDocument(),
    Timesheet.actions.setOwner({ ownerAddress: "0xa" }),
  );
  const close = connect({
    documents: () => Promise.resolve([doc]),
    held: () => [doc],
    create: () => Promise.reject(new Error("Unexpected sheet")),
    write: (_, actions) => {
      for (const action of actions) doc = Timesheet.reducer(doc, action);
      return actions[0].type === "ADD_ENTRIES"
        ? Promise.reject(new Error("Lost reply"))
        : Promise.resolve();
    },
  });
  try {
    const stopped = await importTime(plan([row]), () => {});
    expect(doc.state.global.entries).toHaveLength(1);
    expect(stopped).toMatchObject({ entries: 0, batches: [] });
    expect(stopped.unsure?.ids).toHaveLength(1);
    await undoImport(stopped, () => {});
    expect(doc.state.global.entries).toEqual([]);
  } finally {
    close();
  }
});
