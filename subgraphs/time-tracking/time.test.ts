import { describe, expect, it } from "vitest";
import {
  summaryByClient,
  summaryByDay,
  summaryByMember,
  summaryByProject,
  timeEntries,
} from "./time.js";

type Sheets = Parameters<typeof timeEntries>[0];
type Entry = Sheets[number]["state"]["entries"][number];

const entry = (over: Partial<Entry>): Entry => ({
  id: "e",
  description: "",
  projectId: "p1",
  start: "2026-12-28T09:00:00.000Z",
  end: "2026-12-28T10:00:00.000Z",
  billable: true,
  tags: [],
  ...over,
});
const sheet = (ownerAddress: string, entries: Entry[]): Sheets[number] => ({
  id: ownerAddress,
  state: { ownerAddress, timeZone: null, entries, running: null },
});
const workspace: Parameters<typeof timeEntries>[1] = {
  projects: [
    {
      id: "p1",
      name: "Website",
      color: "#123456",
      clientId: "c1",
      billable: true,
      hourlyRate: null,
      estimatedHours: null,
      status: "ACTIVE",
    },
  ],
  clients: [{ id: "c1", name: "Aurora", status: "ACTIVE" }],
};

const all = timeEntries(
  [
    sheet("0xA", [
      entry({ id: "1" }),
      entry({
        id: "2",
        projectId: null,
        billable: false,
        start: "2026-12-29T09:00:00.000Z",
        end: "2026-12-29T09:30:00.000Z",
      }),
    ]),
    sheet("0xb", [entry({ id: "3", start: "2026-12-28T08:00:00.000Z" })]),
  ],
  workspace,
);

describe("timeEntries", () => {
  it("names the project and client, oldest first", () => {
    expect(all.map((e) => e.entryId)).toEqual(["0xb:3", "0xA:1", "0xA:2"]);
    expect(all[1]).toMatchObject({
      projectName: "Website",
      clientName: "Aurora",
      durationSeconds: 3600,
      day: "2026-12-28",
      week: "2026-W53",
    });
    expect(all[2]).toMatchObject({ projectName: null, clientName: null });
  });

  it("takes the start of a range and leaves its end out, in any time zone", () => {
    const sheets = [
      sheet("0xa", [
        entry({ id: "first", start: "2026-12-28T00:00:00.000Z" }),
        entry({ id: "last", start: "2026-12-29T00:00:00.000Z" }),
      ]),
    ];
    const range = {
      from: "2026-12-28T01:00:00+01:00",
      to: "2026-12-29T01:00:00+01:00",
    };
    expect(
      timeEntries(sheets, workspace, range).map((e) => e.entryLocalId),
    ).toEqual(["first"]);
  });

  it("works in a drive without a workspace", () => {
    expect(timeEntries([sheet("0xa", [entry({})])], null)).toMatchObject([
      { projectId: "p1", projectName: null },
    ]);
  });
});

it("adds up by day, project, client and person", () => {
  expect(summaryByDay(all)).toEqual([
    { day: "2026-12-28", durationSeconds: 10_800, billableSeconds: 10_800 },
    { day: "2026-12-29", durationSeconds: 1800, billableSeconds: 0 },
  ]);
  expect(summaryByProject(all).map((p) => p.projectName)).toEqual([
    "Website",
    null,
  ]);
  expect(summaryByClient(all)[0]).toMatchObject({ clientName: "Aurora" });
  expect(summaryByMember(all, new Map([["0xa", "Olive"]]))).toEqual([
    {
      address: "0xb",
      name: null,
      durationSeconds: 7200,
      billableSeconds: 7200,
    },
    {
      address: "0xa",
      name: "Olive",
      durationSeconds: 5400,
      billableSeconds: 3600,
    },
  ]);
});
