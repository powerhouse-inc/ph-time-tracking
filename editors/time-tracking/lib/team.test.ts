import type { Member } from "document-models/timetracking-workspace";
import { describe, expect, it } from "vitest";
import { printedEntries, printedSummary, printedTeam } from "./pdf/printed.js";
import { reportPdf } from "./pdf/save-report.js";
import type { Sheet, Workspace } from "./read.js";
import { rowsOf } from "./report.js";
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
