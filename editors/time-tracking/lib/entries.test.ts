import type { TimeEntry } from "document-models/timesheet";
import { expect, it } from "vitest";
import { daysOf, recentWork, tagsIn } from "./entries.js";

const entry = (id: string, day: number, more: Partial<TimeEntry> = {}) => ({
  id,
  description: "Coding",
  projectId: null,
  start: new Date(2026, 5, day, 9, Number(id)).toISOString(),
  end: new Date(2026, 5, day, 10).toISOString(),
  billable: false,
  tags: [],
  ...more,
});

it("days come newest first, and the same work of a day is one group", () => {
  const days = daysOf([
    entry("1", 10),
    entry("2", 11, { tags: ["a", "b"] }),
    entry("3", 11, { description: "Call" }),
    entry("4", 11, { tags: ["b", "a"] }),
  ]);
  expect(days.map((d) => d.key)).toEqual(["2026-06-11", "2026-06-10"]);
  expect(days[0]?.groups.map((g) => g.map((e) => e.id))).toEqual([
    ["4", "2"],
    ["3"],
  ]);
});

it("recent work is offered once each, by what was typed", () => {
  const entries = [
    entry("1", 10),
    entry("2", 12),
    entry("3", 11, { description: "Call Ada" }),
    entry("4", 13, { description: "" }),
  ];
  expect(recentWork(entries, "").map((e) => e.id)).toEqual(["2", "3"]);
  expect(recentWork(entries, " ada").map((e) => e.id)).toEqual(["3"]);
  expect(recentWork(entries, "", 1)).toHaveLength(1);
});

it("tags are listed once, in order", () => {
  expect(
    tagsIn([
      { entries: [{ tags: ["ui", "call"] }] },
      { entries: [{ tags: ["Admin", "ui"] }] },
    ]),
  ).toEqual(["Admin", "call", "ui"]);
});
