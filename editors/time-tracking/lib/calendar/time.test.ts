import { describe, expect, it } from "vitest";
import { formatPeriod, weekNumber } from "./time.js";

describe("the number of a week", () => {
  it("is that of its Thursday's year", () => {
    expect(weekNumber(new Date(2026, 11, 28))).toBe(53);
    expect(weekNumber(new Date(2027, 0, 3))).toBe(53);
    expect(weekNumber(new Date(2027, 0, 4))).toBe(1);
    expect(weekNumber(new Date(2026, 5, 10))).toBe(24);
    expect(formatPeriod(new Date(2026, 11, 29), "week")).toMatch(/· W53$/);
  });
});
