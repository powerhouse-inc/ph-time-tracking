import type { TimeEntry } from "document-models/timesheet";
import { describe, expect, it } from "vitest";
import { printedSummary } from "./pdf/printed.js";
import { reportPdf } from "./pdf/save-report.js";
import type { Workspace } from "./read.js";
import {
  barsOf,
  csvOf,
  groupsOf,
  NO_FILTERS,
  PRESETS,
  rangeName,
  rounded,
  rowsOf,
  select,
  stepRange,
  sumOf,
} from "./report.js";

const workspace: Workspace = {
  id: "w",
  name: "Studio",
  currency: "EUR",
  members: [
    {
      id: "m1",
      name: "Ada",
      address: "0xAAAA",
      did: null,
      avatarUrl: null,
      weeklyHours: null,
      role: "ADMIN",
      status: "ACTIVE",
    },
  ],
  clients: [{ id: "c1", name: "Aurora", status: "ACTIVE" }],
  projects: [
    {
      id: "p1",
      name: "Website",
      color: "#fff",
      clientId: "c1",
      billable: true,
      hourlyRate: 100,
      estimatedHours: null,
      status: "ACTIVE",
    },
  ],
};
const entry = (
  id: string,
  day: number,
  hours: number,
  more: Partial<TimeEntry> = {},
): TimeEntry => ({
  id,
  description: "Coding",
  projectId: "p1",
  start: new Date(2026, 5, day, 9).toISOString(),
  end: new Date(2026, 5, day, 9 + hours).toISOString(),
  billable: true,
  tags: [],
  ...more,
});
const rows = rowsOf(
  [
    {
      id: "s1",
      ownerAddress: "0xaaaa",
      entries: [
        entry("1", 8, 2),
        entry("2", 9, 1, { billable: false, tags: ["call"] }),
      ],
    },
    {
      id: "s2",
      ownerAddress: "0x1234567890abcdef",
      entries: [entry("3", 15, 3, { projectId: null })],
    },
  ],
  workspace,
);
const june = { from: new Date(2026, 5, 1), to: new Date(2026, 6, 1) };
const ids = (some: typeof rows) => some.map((r) => r.id);

describe("rows", () => {
  it("name the person, project and client, newest first", () => {
    expect(ids(rows)).toEqual(["3", "2", "1"]);
    expect(rows[2]).toMatchObject({
      person: "Ada",
      owner: "0xaaaa",
      project: { name: "Website" },
      client: { name: "Aurora" },
    });
    expect(rows[0]).toMatchObject({
      person: "0x1234…cdef",
      project: undefined,
    });
  });

  it("are worth something only when billable and with a rate", () => {
    expect(rows.map((r) => r.amount)).toEqual([0, 0, 200]);
    expect(sumOf(rows)).toEqual({
      seconds: 6 * 3600,
      billable: 5 * 3600,
      amount: 200,
    });
  });
});

describe("a selection", () => {
  const with_ = (filters: Partial<typeof NO_FILTERS>) =>
    ids(select(rows, june, { ...NO_FILTERS, ...filters }));
  it("holds what starts in the period", () => {
    const week = { from: new Date(2026, 5, 8), to: new Date(2026, 5, 15) };
    expect(ids(select(rows, week, NO_FILTERS))).toEqual(["2", "1"]);
  });
  it("follows each filter, also for what has none", () => {
    expect(with_({ people: ["0xaaaa"] })).toEqual(["2", "1"]);
    expect(with_({ projects: [""] })).toEqual(["3"]);
    expect(with_({ clients: ["c1"], billable: "yes" })).toEqual(["1"]);
    expect(with_({ tags: ["call"] })).toEqual(["2"]);
    expect(with_({ tags: [""] })).toEqual(["3", "1"]);
  });
});

it("groups add up, the longest first", () => {
  expect(
    groupsOf(rows, "project").map((g) => [g.name, g.seconds / 3600]),
  ).toEqual([
    ["No project", 3],
    ["Website", 3],
  ]);
  expect(groupsOf(rows, "person")[1]).toMatchObject({ name: "Ada" });
});

describe("a period", () => {
  const today = new Date(2026, 5, 17, 12);
  const named = (name: string) =>
    PRESETS.find((p) => p.name === name)!.range(today);
  it("has a name when it is a usual one", () => {
    for (const { name } of PRESETS)
      expect(rangeName(named(name), today)).toBe(name);
    expect(
      rangeName(
        { from: new Date(2026, 5, 2), to: new Date(2026, 5, 5) },
        today,
      ),
    ).toMatch(/2.*4/);
  });
  it("steps by its own length, whole months as months", () => {
    expect(rangeName(stepRange(named("This week"), -1), today)).toBe(
      "Last week",
    );
    expect(rangeName(stepRange(named("This month"), -1), today)).toBe(
      "Last month",
    );
    expect(rangeName(stepRange(named("Last year"), 1), today)).toBe(
      "This year",
    );
  });
  it("is cut into days, weeks or months", () => {
    const week = { from: new Date(2026, 5, 8), to: new Date(2026, 5, 15) };
    expect(barsOf(rows, week).map((b) => b.seconds / 3600)).toEqual([
      2, 1, 0, 0, 0, 0, 0,
    ]);
    expect(barsOf(rows, june)).toHaveLength(30);
    expect(barsOf(rows, named("This year"))).toHaveLength(12);
    const quarter = { from: new Date(2026, 3, 1), to: new Date(2026, 6, 1) };
    const weeks = barsOf(rows, quarter);
    expect(weeks).toHaveLength(14);
    expect(weeks.reduce((sum, b) => sum + b.seconds, 0)).toBe(6 * 3600);
  });
});

describe("rounding", () => {
  it("takes each entry to the nearest step, with its worth", () => {
    const [last] = rowsOf(
      [
        {
          id: "s",
          ownerAddress: "0xaaaa",
          entries: [
            entry("a", 8, 1, {
              end: new Date(2026, 5, 8, 10, 8).toISOString(),
            }),
          ],
        },
      ],
      workspace,
    );
    expect(rounded([last!], 15)).toMatchObject([
      { seconds: 75 * 60, amount: 125 },
    ]);
    expect(rounded([last!], 0)).toMatchObject([{ seconds: 68 * 60 }]);
    expect(rounded([{ ...last!, seconds: 60 }], 15)).toMatchObject([
      { seconds: 0, amount: 0 },
    ]);
  });
});

describe("the file for a spreadsheet", () => {
  it("has the amount only where a currency is given", () => {
    expect(csvOf(rows).split("\r\n")[0]).not.toContain("Amount");
    const [head, , , last] = csvOf(rows, "EUR").split("\r\n");
    expect(head).toContain("Amount (EUR)");
    expect(last).toMatch(/^Ada,Aurora,Website,Coding,Yes,2026-06-08,.*,200$/);
  });
  it("quotes what would break it, and never holds a formula", () => {
    const [row] = rows;
    const file = csvOf([{ ...row!, description: '=1+1, "x"' }]);
    expect(file).toContain(`"'=1+1, ""x"""`);
  });
});

it("prints a report by every grouping", () => {
  const sheet = {
    id: "s1",
    ownerAddress: "0xaaaa",
    timeZone: null,
    running: null,
    entries: [
      {
        id: "e1",
        description: "Homepage",
        projectId: "p1",
        start: "2026-12-28T09:00:00.000Z",
        end: "2026-12-28T10:00:00.000Z",
        billable: true,
        tags: [],
      },
    ],
  };
  const rows = rowsOf([sheet], workspace);
  const week = { from: new Date(2026, 11, 28), to: new Date(2027, 0, 4) };
  for (const by of ["project", "client", "person", "description"] as const) {
    for (const { color } of groupsOf(rows, by)) expect(color).toMatch(/^#/);
    const printed = printedSummary("Studio", rows, week, by, "EUR");
    expect(reportPdf(printed).getNumberOfPages()).toBe(1);
  }
});
