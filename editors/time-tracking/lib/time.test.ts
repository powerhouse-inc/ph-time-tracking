import { describe, expect, it } from "vitest";
import {
  dayName,
  formatDuration,
  parseDuration,
  secondsOf,
  startOfWeek,
} from "./time.js";

it("a duration is written with its hours, minutes and seconds", () => {
  expect(formatDuration(0)).toBe("0:00:00");
  expect(formatDuration(5405)).toBe("1:30:05");
  expect(formatDuration(100 * 3600)).toBe("100:00:00");
});

it.each([
  ["1:30", 5400],
  ["1:30:15", 5415],
  ["1.5", 5400],
  ["1,5", 5400],
  [".5", 1800],
  ["2", 7200],
  ["90m", 5400],
  ["90 min", 5400],
  ["1h 30m", 5400],
  ["1h30", null],
  ["45s", 45],
  ["1:75", null],
  ["-1", null],
  ["soon", null],
  ["", null],
])("typed as %j it lasts %j seconds", (typed, seconds) => {
  expect(parseDuration(typed)).toBe(seconds);
});

it("a span that ends before it starts lasts nothing", () => {
  const start = "2026-06-13T10:00:00.000Z";
  expect(secondsOf({ start, end: "2026-06-13T09:00:00.000Z" })).toBe(0);
});

describe("a day", () => {
  const today = new Date(2026, 11, 29, 15);
  it("is named after how near it is", () => {
    expect(dayName("2026-12-29", today)).toBe("Today");
    expect(dayName("2026-12-28", today)).toBe("Yesterday");
    expect(dayName("2026-12-27", today)).not.toContain("2026");
    expect(dayName("2025-12-27", today)).toContain("2025");
  });
  it("is in the week of its Monday, a Sunday too", () => {
    expect(startOfWeek(new Date(2026, 11, 27, 23))).toEqual(
      new Date(2026, 11, 21),
    );
    expect(startOfWeek(new Date(2026, 11, 28))).toEqual(new Date(2026, 11, 28));
  });
});
