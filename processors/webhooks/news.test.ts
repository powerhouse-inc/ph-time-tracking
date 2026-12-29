import { describe, expect, it } from "vitest";
import type { WorkspaceState } from "../../document-models/timetracking-workspace/index.js";
import { setupChange, together, type Happened } from "./happened.js";
import { newsOf } from "./news.js";

const space: WorkspaceState = {
  name: "Northwind",
  currency: null,
  members: [
    {
      id: "ben",
      address: "0xB",
      did: null,
      name: "ben@example.com",
      avatarUrl: null,
      role: "MEMBER",
      status: "ACTIVE",
      weeklyHours: null,
    },
  ],
  clients: [],
  projects: [],
};
const about = (happened: Happened) =>
  newsOf({
    at: new Date("2026-12-29T15:00:00.000Z"),
    driveId: "space",
    space,
    sheet: {
      ownerAddress: "0xb",
      timeZone: "Mars/Olympus",
      running: null,
      entries: [
        {
          id: "one",
          description: "",
          projectId: null,
          start: "2026-12-29T14:00:00.000Z",
          end: "2026-12-29T15:00:00.000Z",
          billable: true,
          tags: [],
        },
      ],
    },
    doer: { address: "0xb", through: undefined },
    happened,
  });

describe("news", () => {
  it("keeps an e-mail address to itself, as an actor and in the setup", () => {
    const change = setupChange(
      { type: "SET_MEMBER_ROLE", input: { id: "ben", role: "ADMIN" } },
      space,
    )!;
    expect(about(change.happened)).toMatchObject({
      name: "Someone",
      actor: { name: "Someone" },
    });
  });

  it("falls back to UTC for a time zone nobody knows", () => {
    expect(
      about({ kind: "ENTRY", entryId: "one", steps: ["added"], before: null }),
    ).toMatchObject({ event: "ENTRY_ADDED", timeZone: "UTC" });
  });

  it("tells of a timer that kept nothing as discarded, also when its entry was deleted at once", () => {
    const before = {
      id: "gone",
      description: "",
      projectId: null,
      start: "2026-12-29T14:00:00.000Z",
      end: null,
      billable: true,
      tags: [],
    };
    for (const steps of [["discarded"], ["stopped", "deleted"]] as const)
      expect(
        about({ kind: "ENTRY", entryId: "gone", steps: [...steps], before }),
      ).toMatchObject({ event: "TIMER_STOPPED", isDiscarded: true });
  });
});

describe("changes to the setup", () => {
  it("are news of their own when they are of another kind", () => {
    const kinds = [
      { type: "UPDATE_MEMBER", input: { id: "ben", name: "Ben" } },
      { type: "SET_MEMBER_ROLE", input: { id: "ben", role: "ADMIN" } },
      { type: "ARCHIVE_MEMBER", input: { id: "ben" } },
    ] as const;
    expect(
      new Set(kinds.map((change) => setupChange(change, space)!.about)).size,
    ).toBe(3);
  });

  it("are one when something new gets its right name", () => {
    expect(
      together(
        { kind: "SETUP", did: "added the project", name: "New project" },
        { kind: "SETUP", did: "changed the project", name: "Web shop" },
      ),
    ).toEqual({ kind: "SETUP", did: "added the project", name: "Web shop" });
  });
});
