import type { TimeEntry } from "document-models/timesheet";
import { describe, expect, it, vi } from "vitest";
import type { TimeLog } from "./api.js";
import { getWeek } from "./calendar/time.js";
import { linesOf, setCell } from "./timesheet.js";

const at = (day: number, hour: number) =>
  new Date(2026, 5, day, hour).toISOString();
const entry = (id: string, day: number, projectId: string | null) => ({
  id,
  description: "",
  projectId,
  start: at(day, 9),
  end: at(day, 11),
  billable: true,
  tags: [],
});
const week = getWeek(new Date(2026, 5, 10));
const entries: TimeEntry[] = [
  entry("1", 8, "p1"),
  entry("2", 9, "p1"),
  entry("3", 9, "p1"),
  entry("4", 10, null),
  entry("5", 1, "p2"),
];
const what = { description: "", projectId: "p1", billable: true, tags: [] };

it("a week has a line for each project with time in it, and for those added", () => {
  const lines = linesOf(entries, week, ["p1", "p3"]);
  expect(lines.map((l) => [l.projectId, l.seconds / 3600])).toEqual([
    ["p1", 6],
    ["", 2],
    ["p3", 0],
  ]);
  expect(lines[0]?.cells.map((c) => c.seconds / 3600)).toEqual([
    2, 4, 0, 0, 0, 0, 0,
  ]);
});

describe("a cell", () => {
  const typed = (day: number, hours: number) => {
    const log = {
      add: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    };
    const cell = linesOf(entries, week, [])[0]!.cells[day]!;
    void setCell(log as unknown as TimeLog, cell, hours * 3600, what, entries);
    return log;
  };

  it("with one entry makes it longer, shorter, or takes it away", () => {
    expect(typed(0, 5).update).toHaveBeenCalledWith(["1"], { end: at(8, 14) });
    expect(typed(0, 0).remove).toHaveBeenCalledWith([entries[0]]);
    expect(typed(0, 2).update).not.toHaveBeenCalled();
  });

  it("without one adds it after the day's last, or at nine", () => {
    expect(typed(2, 1).add).toHaveBeenCalledWith(what, {
      start: at(10, 11),
      end: at(10, 12),
    });
    expect(typed(3, 1).add).toHaveBeenCalledWith(what, {
      start: at(11, 9),
      end: at(11, 10),
    });
  });

  it("keeps a long day within the day", () => {
    expect(typed(3, 24).add).toHaveBeenCalledWith(what, {
      start: at(11, 0),
      end: at(12, 0),
    });
  });

  it("with several entries is left alone", () => {
    const { add, update, remove } = typed(1, 8);
    expect(add).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
