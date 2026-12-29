import type { Member } from "document-models/timetracking-workspace";
import { describe, expect, it } from "vitest";
import { printedEntries, printedSummary, printedTeam } from "./pdf/printed.js";
import { reportPdf } from "./pdf/save-report.js";
import type { Sheet, Workspace } from "./read.js";
import { newAddress } from "./address.js";
import { namedWorkspace, namesToSave } from "./names.js";
import { csvOf, rowsOf } from "./report.js";
import { teamTime } from "./team.js";

const member = (name: string, more: Partial<Member> = {}): Member => ({
  id: name,
  name,
  address: `0x${name.toUpperCase()}`,
  did: null,
  avatarUrl: null,
  weeklyHours: null,
  role: "MEMBER",
  status: "ACTIVE",
  ...more,
});
const workspace: Workspace = {
  id: "w",
  name: "Studio",
  currency: "EUR",
  members: [
    member("ada", { weeklyHours: 40 }),
    member("bo"),
    member("cy", { status: "ARCHIVED" }),
    member("di", { status: "ARCHIVED" }),
  ],
  clients: [],
  projects: [
    {
      id: "p",
      name: "Website",
      color: "#ff0000",
      clientId: null,
      billable: true,
      hourlyRate: 50,
      estimatedHours: null,
      status: "ACTIVE",
    },
  ],
};
/** Two hours from nine o'clock on a day in June 2026. */
const sheet = (owner: string, ...days: number[]): Sheet => ({
  id: owner,
  ownerAddress: `0x${owner}`,
  timeZone: null,
  running: null,
  entries: days.map((day) => ({
    id: `${owner}${day}`,
    description: "Coding 🚀",
    projectId: "p",
    start: new Date(2026, 5, day, 9).toISOString(),
    end: new Date(2026, 5, day, 11).toISOString(),
    billable: true,
    tags: [],
  })),
});
const sheets = [sheet("ada", 1, 8, 9), sheet("cy", 8), sheet("di", 1)];
const rows = rowsOf(sheets, workspace);
const week = { from: new Date(2026, 5, 8), to: new Date(2026, 5, 15) };
const now = new Date(2026, 5, 9, 15);
const team = teamTime(workspace, sheets, rows, week, now);

describe("the team's time", () => {
  it("has everybody who is in the team, and who left with time in the period", () => {
    expect(team.map((one) => [one.name, one.seconds / 3600])).toEqual([
      ["ada", 4],
      ["bo", 0],
      ["cy", 2],
    ]);
  });
  it("knows when somebody last worked, whatever they entered ahead", () => {
    const ahead = [sheet("ada", 1, 8, 12), sheet("bo", 12)];
    const [ada, bo] = teamTime(
      workspace,
      ahead,
      rowsOf(ahead, workspace),
      week,
      now,
    );
    expect(ada!.lastEnd).toBe(new Date(2026, 5, 8, 11).toISOString());
    expect(bo!.lastEnd).toBeUndefined();
  });
  it("has whoever tracks right now, in the team or not", () => {
    const running = {
      id: "now",
      description: "",
      projectId: null,
      start: now.toISOString(),
      billable: false,
      tags: [],
    };
    const guest = { ...sheet("eve"), running };
    expect(
      teamTime(workspace, [...sheets, guest], rows, week, now).at(-1),
    ).toMatchObject({ address: "0xeve", running, member: undefined });
  });
  it("counts today, the last time they worked, and what was planned", () => {
    expect(team[0]).toMatchObject({
      today: 7200,
      planned: 40 * 3600,
      amount: 200,
      lastEnd: new Date(2026, 5, 9, 11).toISOString(),
    });
    expect(team[1]).toMatchObject({ today: 0, planned: undefined });
  });
});

describe("a report on paper", () => {
  it("has the same numbers, and money only where a currency is given", () => {
    const report = printedTeam("Studio", team, week, "EUR");
    expect(report.total).toEqual(["Total", "6:00:00", "–", "100%", "€300.00"]);
    expect(report.rows[0]!.cells).toEqual([
      "ada",
      "4:00:00",
      "10%",
      "100%",
      "€200.00",
    ]);
    expect(
      printedSummary("Studio", rows, week, "person", undefined).head,
    ).toEqual(["Person", "Time", "Share"]);
  });
  it("becomes a PDF, also with letters the font doesn't have", () => {
    for (const report of [
      printedEntries("Studio", rows, week, "EUR"),
      printedTeam("Studio", team, week, "EUR"),
    ]) {
      const file = reportPdf(report).output();
      expect(file.startsWith("%PDF-")).toBe(true);
      expect(file.length).toBeGreaterThan(5000);
    }
  });
});

describe("the names the team sees", () => {
  const stored = {
    ...workspace,
    members: [
      member("first"),
      member("second", { address: "0x12F1C5" }),
      member("third", { address: "0x34f1c5" }),
      member("manual"),
    ],
  };
  const names = new Map([
    ["0xfirst", "Frank"],
    ["0x12f1c5", "frank"],
    ["0x34f1c5", "Frank"],
    ["0xmanual", null],
    ["0xeve", "Eve"],
  ]);
  const shown = namedWorkspace(stored, names, ["0xeve"]);

  it("keeps the first name plain and extends shared endings as needed", () => {
    expect(shown.members.map((m) => m.name)).toEqual([
      "Frank",
      "frank (f1c5)",
      "Frank (34f1c5)",
      "manual",
    ]);
    expect(stored.members[0].name).toBe("first");
    expect(namedWorkspace(shown, names, []).members).toEqual(shown.members);
  });

  it("includes guests in reports without putting them on the team", () => {
    const sheets = [sheet("first", 8), sheet("eve", 9)];
    const rows = rowsOf(sheets, shown);
    expect(csvOf(rows)).toContain("Eve,");
    expect(
      printedEntries("Studio", rows, week, undefined).rows[0].cells,
    ).toContain("Eve");
    expect(teamTime(shown, sheets, rows, week, now).at(-1)).toMatchObject({
      name: "Eve",
      member: undefined,
    });
  });

  it("only sends changed names once for an admin with write access", () => {
    const sent = new Map<string, string>();
    const changes = (controls: boolean, writable: boolean) =>
      namesToSave(stored, shown, controls, writable, sent);
    expect(changes(false, true)).toEqual([]);
    expect(changes(true, false)).toEqual([]);
    expect(changes(true, true)).toEqual([
      { id: "first", name: "Frank" },
      { id: "second", name: "frank (f1c5)" },
      { id: "third", name: "Frank (34f1c5)" },
    ]);
    expect(changes(true, true)).toEqual([]);
    expect(namesToSave(shown, shown, true, true, sent)).toEqual([]);
    const renamed = namedWorkspace(shown, new Map([["0xfirst", "Ada"]]), []);
    expect(namesToSave(shown, renamed, true, true, sent)).toEqual([
      { id: "first", name: "Ada" },
    ]);
  });
});

it("requires a fresh wallet and refuses archived members too", () => {
  const address = "0x" + "AB".repeat(20);
  const known = member("Sam", { status: "ARCHIVED", address });
  expect(newAddress(" ", [])).toEqual({});
  expect(newAddress("0x12", []).problem).toContain("40");
  expect(newAddress(address.toLowerCase(), [known])).toEqual({
    problem: "This is the address of Sam.",
  });
  expect(newAddress(" " + address, [])).toEqual({
    address: address.toLowerCase(),
  });
});

it("leaves the wallet out of a member update even when the caller passes a whole record", async () => {
  const { connect } = await import("../data/connection.js");
  const { workspaceApi } = await import("./api.js");
  const close = connect({
    documents: async () => [],
    held: () => [],
    create: async () => "unused",
    write: async (_, actions) => {
      expect(actions[0].input).toEqual({
        id: "a",
        name: "Ada",
        status: "ACTIVE",
        weeklyHours: 32,
      });
    },
  });
  try {
    await workspaceApi.updateMember(
      "w",
      "a",
      member("Ada", { weeklyHours: 32 }),
    );
  } finally {
    close();
  }
});
