import { describe, expect, it } from "vitest";
import {
  byClient,
  byDay,
  byPerson,
  byProject,
  entryOf,
  rowsIn,
  type Asked,
} from "./time.js";

type Sheets = Parameters<typeof rowsIn>[0]["sheets"];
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
const workspace: Parameters<typeof rowsIn>[0]["workspace"] = {
  name: "Studio",
  currency: null,
  members: [
    {
      id: "olive",
      address: "0xA",
      did: null,
      name: "Olive",
      avatarUrl: null,
      role: "ADMIN",
      status: "ACTIVE",
      weeklyHours: null,
    },
  ],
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

const rowsOf = (sheets: Sheets, asked?: Asked) =>
  rowsIn({ sheets, workspace }, asked);
const all = rowsOf([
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
]);
const entries = all.map(entryOf);

describe("an entry", () => {
  it("names the project and client, oldest first", () => {
    expect(entries.map((e) => e.entryId)).toEqual(["0xb:3", "0xA:1", "0xA:2"]);
    expect(entries[1]).toMatchObject({
      projectName: "Website",
      clientName: "Aurora",
      durationSeconds: 3600,
      day: "2026-12-28",
      week: "2026-W53",
    });
    expect(entries[2]).toMatchObject({ projectName: null, clientName: null });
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
    expect(rowsOf(sheets, range).map((row) => row.id)).toEqual(["first"]);
  });

  it("is of one person when that is asked", () => {
    const sheets = [
      sheet("0xA", [entry({ id: "1" })]),
      sheet("0xb", [entry({})]),
    ];
    expect(
      rowsOf(sheets, { ownerAddress: "0xa" }).map((row) => row.id),
    ).toEqual(["1"]);
  });
});

it("adds up by day, project, client and person", () => {
  expect(byDay(all)).toEqual([
    { day: "2026-12-28", durationSeconds: 10_800, billableSeconds: 10_800 },
    { day: "2026-12-29", durationSeconds: 1800, billableSeconds: 0 },
  ]);
  expect(byProject(all).map((p) => p.projectName)).toEqual(["Website", null]);
  expect(byClient(all)[0]).toMatchObject({ clientName: "Aurora" });
  expect(byPerson(all, workspace)).toEqual([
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

it("refuses a range that can't be read, instead of answering with nothing", () => {
  for (const asked of [{ from: "yesterday" }, { to: "2026-13-40" }])
    expect(() => rowsOf([], asked)).toThrow("has to be a day or a time");
});
