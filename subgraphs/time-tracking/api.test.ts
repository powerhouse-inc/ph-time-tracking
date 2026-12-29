import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  BEN,
  CORA,
  createBench,
  OLIVE,
  PROJECT,
  STRANGER,
  type Bench,
} from "./testing.js";

let bench: Bench;
beforeAll(async () => {
  bench = await createBench();
});
afterAll(() => bench.stop());

let driveId: string;
beforeEach(async () => {
  bench.guests.clear();
  [OLIVE, BEN, CORA].forEach((one) => bench.guests.add(one));
  ({ driveId } = await bench.space());
});

const nine = {
  start: "2026-12-28T09:00:00.000Z",
  end: "2026-12-28T11:00:00.000Z",
};
const change = (name: string, args: object, caller?: string) =>
  bench.run<{ timesheetId: string; entryLocalId: string }>(
    name,
    { driveId, ...args },
    caller,
  );
const sheetOf = async (owner: string) =>
  (await bench.seen(driveId, OLIVE))!.sheets.find(
    (one) => one.ownerAddress === owner,
  )!;

describe("who sees what", () => {
  beforeEach(async () => {
    await bench.sheetFor(driveId, BEN, [{ id: "b", ...nine }]);
    await bench.sheetFor(driveId, CORA, [{ id: "c", ...nine }]);
  });

  it("shows an admin everybody's time and what it is worth", async () => {
    const seen = await bench.seen(driveId, OLIVE);
    expect(seen).toMatchObject({
      rights: { manages: true, controls: true },
      workspace: { currency: "EUR", projects: [{ hourlyRate: 100 }, {}] },
    });
    expect(seen!.sheets).toHaveLength(2);
    expect(await bench.run("tt_timeEntries", { driveId }, OLIVE)).toHaveLength(
      2,
    );
  });

  it("shows an employee only their own time, and no rates", async () => {
    const seen = await bench.seen(driveId, BEN);
    expect(seen!.sheets.map((one) => one.ownerAddress)).toEqual([BEN]);
    expect(seen!.workspace.projects[0]!.hourlyRate).toBeNull();
    expect(await bench.run("tt_teamReport", { driveId }, BEN)).toMatchObject([
      { name: "Ben Hill", durationSeconds: 7200 },
    ]);
    expect(
      await bench.run("tt_timeEntries", { driveId, ownerAddress: CORA }, BEN),
    ).toEqual([]);
  });

  it("shows nothing to somebody who may not open the drive", async () => {
    await expect(bench.seen(driveId, STRANGER)).rejects.toThrow(/Forbidden/);
    await expect(bench.seen(driveId)).rejects.toThrow(/Forbidden/);
  });

  it("shows no time to somebody outside the team", async () => {
    bench.guests.add(STRANGER);
    expect((await bench.seen(driveId, STRANGER))!.sheets).toEqual([]);
  });
});

describe("changing time", () => {
  it("makes a sheet for a person's first entry, and only one", async () => {
    const added = await Promise.all([
      change("tt_addEntry", { ...nine, projectId: PROJECT }, BEN),
      change("tt_addEntry", { ...nine, description: " Call " }, BEN),
    ]);
    expect(added[0].timesheetId).toBe(added[1].timesheetId);
    const { ownerAddress, entries } = await sheetOf(BEN);
    expect(ownerAddress).toBe(BEN);
    // Billable as the project is, unless somebody says otherwise.
    expect(entries.map((one) => [one.description, one.billable])).toEqual([
      ["", true],
      ["Call", false],
    ]);
  });

  it("starts a timer, and stops and keeps the one that ran", async () => {
    await change("tt_startTimer", { description: "First" }, BEN);
    const { entryLocalId } = await change(
      "tt_startTimer",
      { description: "Second" },
      BEN,
    );
    expect(await sheetOf(BEN)).toMatchObject({
      entries: [{ description: "First" }],
      running: { id: entryLocalId, description: "Second" },
    });
    await change("tt_stopTimer", {}, BEN);
    expect(await sheetOf(BEN)).toMatchObject({
      entries: [{}, { id: entryLocalId }],
      running: null,
    });
    await expect(change("tt_stopTimer", {}, BEN)).rejects.toThrow(
      "No timer runs.",
    );
  });

  it("changes only what is given, and deletes", async () => {
    const { entryLocalId } = await change(
      "tt_addEntry",
      { ...nine, description: "Call", projectId: PROJECT, tags: ["phone"] },
      BEN,
    );
    await change(
      "tt_updateEntry",
      { entryLocalId, end: "2026-12-28T10:00:00.000Z", projectId: null },
      BEN,
    );
    expect((await sheetOf(BEN)).entries).toEqual([
      {
        id: entryLocalId,
        description: "Call",
        projectId: null,
        billable: false,
        tags: ["phone"],
        start: nine.start,
        end: "2026-12-28T10:00:00.000Z",
      },
    ]);
    await change("tt_deleteEntry", { entryLocalId }, BEN);
    expect((await sheetOf(BEN)).entries).toEqual([]);
  });

  it("tells what the sheet refuses", async () => {
    await expect(
      change("tt_addEntry", { start: nine.end, end: nine.start }, BEN),
    ).rejects.toThrow("End must be after start");
    await expect(
      change("tt_deleteEntry", { entryLocalId: "none" }, BEN),
    ).rejects.toThrow("There is no such entry.");
    await expect(
      change("tt_addEntry", { ...nine, projectId: "none" }, BEN),
    ).rejects.toThrow("There is no such project.");
  });

  it("lets admins change everybody's time, and nobody else", async () => {
    await change("tt_addEntry", { ...nine, ownerAddress: BEN }, OLIVE);
    expect((await sheetOf(BEN)).entries).toHaveLength(1);
    await expect(
      change("tt_addEntry", { ...nine, ownerAddress: CORA }, BEN),
    ).rejects.toThrow("Only an admin");
    await expect(
      change("tt_addEntry", { ...nine, ownerAddress: STRANGER }, OLIVE),
    ).rejects.toThrow("They aren’t in the team.");
    await expect(change("tt_addEntry", nine, STRANGER)).rejects.toThrow(
      /Forbidden/,
    );
  });

  it("gives an admin's bot no more rights than whoever asked it", async () => {
    const asked = { ...nine, askedBy: BEN };
    await change("tt_addEntry", { ...asked, ownerAddress: BEN }, OLIVE);
    await expect(
      change("tt_addEntry", { ...asked, ownerAddress: CORA }, OLIVE),
    ).rejects.toThrow("Whoever asked may not");
  });

  it("changes nothing for somebody who may only look", async () => {
    bench.onlookers.add(BEN);
    await expect(change("tt_addEntry", nine, BEN)).rejects.toThrow(/Forbidden/);
    await expect(
      change(
        "tt_addEntry",
        { ...nine, askedBy: BEN, ownerAddress: BEN },
        OLIVE,
      ),
    ).rejects.toThrow("Whoever asked may not");
    bench.onlookers.delete(BEN);
  });
});
