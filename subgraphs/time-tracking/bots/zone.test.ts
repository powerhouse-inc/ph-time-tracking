import { expect, it } from "vitest";
import { clockAt, dayAt, isDay, momentOf } from "./zone.js";

it("knows a day of the calendar", () => {
  expect(["2026-12-29", "2028-02-29"].every(isDay)).toBe(true);
  for (const text of ["2026-02-30", "2027-02-29", "2026-13-01", "today", ""])
    expect(isDay(text)).toBe(false);
});

it("begins a day on that day, also where the clocks skip midnight", () => {
  const day = "2026-09-06";
  const zone = "America/Santiago";
  const start = momentOf(day, "00:00", zone);
  expect([dayAt(start, zone), clockAt(start, zone)]).toEqual([day, "01:00"]);
  expect(new Date(start - 1).toISOString()).toBe("2026-09-06T03:59:59.999Z");
});

it("takes a time as the clock on the wall shows it", () => {
  for (const [day, clock, zone, moment] of [
    ["2026-12-29", "9:05", "Europe/Berlin", "2026-12-29T08:05"],
    ["2026-03-29", "01:30", "Europe/Berlin", "2026-03-29T00:30"],
    ["2026-03-29", "03:30", "Europe/Berlin", "2026-03-29T01:30"],
    ["2026-09-05", "23:30", "America/Santiago", "2026-09-06T03:30"],
    ["2026-09-06", "01:30", "America/Santiago", "2026-09-06T04:30"],
  ])
    expect(new Date(momentOf(day, clock, zone)).toISOString()).toBe(
      `${moment}:00.000Z`,
    );
});
