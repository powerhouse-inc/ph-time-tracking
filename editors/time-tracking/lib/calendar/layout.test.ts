import { describe, expect, it } from "vitest";
import { dragged, layoutDay } from "./layout.js";
import { getMonthGrid, yToMinutes } from "./time.js";

const at = (day: number, hour: number, minute = 0) =>
  new Date(2026, 5, day, hour, minute).toISOString();
const entry = (id: string, start: string, end: string) => ({ id, start, end });
const day = (n: number) => new Date(2026, 5, n);
const places = (blocks: ReturnType<typeof layoutDay>) =>
  blocks.map((b) => [b.entry.id, b.from, b.to, b.lane, b.lanes]);

describe("a day's blocks", () => {
  it("stand side by side only while they overlap", () => {
    const blocks = layoutDay(
      [
        entry("a", at(10, 9), at(10, 11)),
        entry("b", at(10, 10), at(10, 12)),
        entry("c", at(10, 13), at(10, 14)),
      ],
      day(10),
    );
    expect(places(blocks)).toEqual([
      ["a", 540, 660, 0, 2],
      ["b", 600, 720, 1, 2],
      ["c", 780, 840, 0, 1],
    ]);
  });

  it("show an entry over midnight on both days", () => {
    const night = [entry("night", at(10, 23), at(11, 2))];
    expect(places(layoutDay(night, day(10)))).toEqual([
      ["night", 1380, 1440, 0, 1],
    ]);
    expect(places(layoutDay(night, day(11)))).toEqual([
      ["night", 0, 120, 0, 1],
    ]);
    expect(layoutDay(night, day(12))).toEqual([]);
  });

  it("leave out one that ends at that midnight", () => {
    const late = [entry("late", at(10, 22), at(11, 0))];
    expect(places(layoutDay(late, day(10)))).toEqual([
      ["late", 1320, 1440, 0, 1],
    ]);
    expect(layoutDay(late, day(11))).toEqual([]);
  });

  it("give two very short entries their own lanes", () => {
    const blocks = layoutDay(
      [
        entry("a", at(10, 9), at(10, 9, 1)),
        entry("b", at(10, 9, 5), at(10, 9, 6)),
      ],
      day(10),
    );
    expect(blocks.map((b) => b.lane)).toEqual([0, 1]);
  });
});

describe("a drag", () => {
  const span = { start: at(10, 9), end: at(10, 10) };
  it("moves an entry whole, over days", () => {
    expect(dragged(span, "move", 2, 30)).toEqual({
      start: at(12, 9, 30),
      end: at(12, 10, 30),
    });
  });
  it("pulls one end, and keeps a quarter of an hour", () => {
    expect(dragged(span, "end", 0, 45).end).toBe(at(10, 10, 45));
    expect(dragged(span, "end", 0, -300).end).toBe(at(10, 9, 15));
    expect(dragged(span, "start", 0, 300).start).toBe(at(10, 9, 45));
    // One that is shorter than a pull leaves it stays as short.
    const short = { start: at(10, 9), end: at(10, 9, 5) };
    for (const grip of ["start", "end"] as const)
      expect(dragged(short, grip, 0, 0)).toEqual(short);
    expect(dragged(short, "end", 0, -15)).toEqual(short);
    expect(dragged(short, "start", 0, 15)).toEqual(short);
    expect(dragged(short, "end", 0, 15).end).toBe(at(10, 9, 20));
  });
});

it("a month's grid starts on the Monday on or before the 1st", () => {
  const grid = getMonthGrid(new Date(2026, 5, 24));
  expect(grid[0]?.getDate()).toBe(1);
  expect(getMonthGrid(new Date(2026, 6, 24))[0]).toEqual(new Date(2026, 5, 29));
  expect(grid).toHaveLength(42);
});

it("a height snaps to a quarter of an hour, within the day", () => {
  expect(yToMinutes(56 * 9 + 3)).toBe(540);
  expect(yToMinutes(-20)).toBe(0);
  expect(yToMinutes(99_999)).toBe(1440);
});
