import { expect, it } from "vitest";
import { readToggl } from "./toggl.js";

const head = "Start date,Start time,Duration";
const file = (text: string, name = "time.csv") => ({ name, text });

it("reads quoted fields, counts physical lines, and prefers the clocks", () => {
  const text =
    '\uFEFF"Email",User,Project,Client,Description,Task,Tags,Start date,Start time,Duration,End date,End time,Billable,Amount ()\r\n' +
    'ada@example.com,Ada,Site,Acme,"Header, ""footer""\r\nline",Design,"ux, ui",2025-12-08,5:37:59 PM,09:00:00,2025-12-08,18:03:23,Yes,\r\n' +
    'bad\r\n"unclosed';
  const { rows, issues, needsOrder } = readToggl([file(text)], "Europe/Berlin");
  expect(needsOrder).toBe(false);
  expect(rows).toEqual([
    {
      file: "time.csv",
      line: 2,
      name: "Ada",
      email: "ada@example.com",
      project: "Site",
      client: "Acme",
      description: 'Design: Header, "footer"\r\nline',
      tags: ["ux", "ui"],
      billable: true,
      start: "2025-12-08T16:37:59.000Z",
      end: "2025-12-08T17:03:23.000Z",
    },
  ]);
  expect(issues).toMatchObject([{ file: "time.csv", line: 4 }, { line: 5 }]);
  expect(issues[0].reason).toContain("start");
  expect(issues[1].reason).toContain("quotes");
});

it("asks about ambiguous dates and takes evidence from end dates across files", () => {
  const first = file(head + "\n05/06/2025,12:04 AM,1:30");
  expect(readToggl([first], "UTC")).toMatchObject({
    needsOrder: true,
    rows: [],
  });
  expect(readToggl([first], "UTC", "day").rows[0].start).toBe(
    "2025-06-05T00:04:00.000Z",
  );
  const second = file(
    "End time,Start time,End date,Start date\n00:00,12:00 PM,12-13-2025,12-12-2025",
    "other.csv",
  );
  const result = readToggl([first, second], "UTC");
  expect(result.needsOrder).toBe(false);
  expect(result.rows.map((row) => row.start)).toEqual([
    "2025-05-06T00:04:00.000Z",
    "2025-12-12T12:00:00.000Z",
  ]);
});

it("uses summer time, elapsed duration across a clock change, and literal text", () => {
  const result = readToggl(
    [
      file(
        head +
          ",Task,Description\n01.07.2025,12:00,00:25:24,=Plan,\n30/03/2025,01:45,1:00,,+Text\n30-03-2025,02:45,1:00",
      ),
    ],
    "Europe/Berlin",
  );
  expect(result.rows).toMatchObject([
    {
      start: "2025-07-01T10:00:00.000Z",
      end: "2025-07-01T10:25:24.000Z",
      description: "=Plan",
    },
    {
      start: "2025-03-30T00:45:00.000Z",
      end: "2025-03-30T01:45:00.000Z",
      description: "+Text",
    },
  ]);
  expect(result.issues).toMatchObject([{ line: 4 }]);
  expect(
    readToggl([file(head + "\n2025-07-01,01:15,0:30")], "Asia/Kathmandu")
      .rows[0].start,
  ).toBe("2025-06-30T19:30:00.000Z");
});

it("refuses summaries, missing columns, invalid dates, reversed spans and missing durations", () => {
  const result = readToggl(
    [
      file("Project,Duration\nAcme,12:00", "summary.csv"),
      file("Start date,Start time,End date", "missing.csv"),
      file(
        head +
          ",End date,End time\n2025-02-29,05:00,1\n2025-02-01,25:10,1\n2025-02-01,05:10,1,2025-02-01,04:59\n2025-02-01,05:10,,\n2025-02-01,05:10,1,,",
      ),
    ],
    "UTC",
  );
  expect(result.rows).toHaveLength(1);
  expect(result.issues.map((i) => i.line)).toEqual([2, 3, 4, 5]);
  expect(result.refused).toMatchObject([
    { file: "summary.csv", reason: expect.stringContaining("totals only") },
    { file: "missing.csv", reason: expect.stringContaining("ended") },
  ]);
  const { refused } = readToggl(
    [
      file(
        "Project,Member,Email,Duration,Duration %\nAcme,Ada,a@b.c,1:00:00,9",
      ),
      file("Name,Phone\nAda,1"),
      file(""),
    ],
    "UTC",
  );
  expect(refused.map(({ reason }) => reason)).toMatchObject([
    expect.stringContaining("instead of the Summary"),
    expect.stringContaining("isn’t Toggl’s Detailed"),
    expect.stringContaining("empty"),
  ]);
});

it("takes a dash for nothing, and leaves out what has no length", () => {
  const { rows, issues } = readToggl(
    [
      file(
        "Description,Billable,Duration,Member,Project,Tags,Start date,Start time,Stop date,Stop time\nA - b,No,1:00:00,Ada,-,-,2026-12-01,09:00:00,2026-12-01,10:00:00\nOn,No,-,Ada,-,-,2026-12-01,11:00:00,2026-12-01,11:00:00",
      ),
    ],
    "UTC",
  );
  expect(rows).toMatchObject([{ description: "A - b", project: "", tags: [] }]);
  expect(issues).toMatchObject([
    { line: 3, reason: expect.stringContaining("no length") },
  ]);
});

it("knows the columns of newer exports", () => {
  const { rows, refused } = readToggl(
    [
      file(
        "Member,Email,Project,Start date,Start time,Stop date,Stop time\nAda,a@b.c,Web,2026-12-01,23:30:00,2026-12-02,00:15:00",
      ),
    ],
    "UTC",
  );
  expect(refused).toEqual([]);
  expect(rows).toMatchObject([
    {
      name: "Ada",
      start: "2026-12-01T23:30:00.000Z",
      end: "2026-12-02T00:15:00.000Z",
    },
  ]);
});

it("reads a year of entries", () => {
  const result = readToggl(
    [file(head + "\n" + "2025-08-01,15:10,0:05\n".repeat(20000))],
    "Europe/Lisbon",
  );
  expect(result.rows).toHaveLength(20000);
});

it("removes a spreadsheet guard only for formula prefixes", () => {
  const text =
    head +
    ",Task,Description,Project,Tags,Client\n2025-12-01,09:00,1,'+Task,'=Text,'-Test,'@tag,'Studio";
  expect(readToggl([file(text)], "UTC").rows[0]).toMatchObject({
    description: "+Task: =Text",
    project: "-Test",
    tags: ["@tag"],
    client: "'Studio",
  });
});

it("asks about conflicting formats only for dates that can mean two days", () => {
  const text =
    head + "\n12/31/2025,09:00,1\n30-12-2025,10:00,1\n01/02/2025,11:00,1";
  expect(readToggl([file(text)], "UTC").needsOrder).toBe(true);
  expect(
    readToggl([file(text)], "UTC", "month").rows.map((r) =>
      r.start.slice(0, 10),
    ),
  ).toEqual(["2025-12-31", "2025-12-30", "2025-01-02"]);
});

it("tells by the duration which of the two like hours in autumn is meant", () => {
  const timesOf = (...cells: string[]) =>
    readToggl(
      [
        file(
          "Start date,Start time,End date,End time,Duration\n" +
            cells.join(","),
        ),
      ],
      "Europe/Berlin",
    ).rows.map(({ start, end }) => [start.slice(11, 16), end.slice(11, 16)]);
  const day = "2025-10-26";
  expect(timesOf(day, "01:30", day, "02:30", "02:00:00")).toEqual([
    ["23:30", "01:30"],
  ]);
  expect(timesOf(day, "01:30", day, "02:30", "01:00:00")).toEqual([
    ["23:30", "00:30"],
  ]);
  expect(timesOf(day, "02:30", day, "03:30", "01:00:00")).toEqual([
    ["01:30", "02:30"],
  ]);
  // Without one that fits, the first is as good a guess as before.
  expect(timesOf(day, "01:30", day, "02:30", "")).toEqual([["23:30", "00:30"]]);
});
