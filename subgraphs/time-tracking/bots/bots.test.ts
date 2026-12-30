import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Timesheet } from "../../../document-models/timesheet/index.js";
import {
  BEN,
  CORA,
  createBench,
  OLIVE,
  STRANGER,
  type Bench,
} from "../testing.js";
import { REGISTRY, type BotContext, type Offer } from "./agreement.js";

let bench: Bench;
let offer: Offer;
beforeAll(async () => {
  bench = await createBench();
  const registry = (
    globalThis as unknown as Record<symbol, Map<string, Offer>>
  )[REGISTRY]!;
  offer = registry.get("@powerhousedao/ph-time-tracking")!;
});
afterAll(() => bench.stop());

/** A Tuesday, 15:30 in Berlin. */
const NOW = Date.parse("2026-12-29T14:30:00.000Z");

let driveId: string;
let sheets: Record<"ben" | "cora", string>;
beforeEach(async () => {
  ({ driveId } = await bench.space());
  sheets = {
    ben: await bench.sheetFor(driveId, BEN, [
      {
        id: "ben-monday-1",
        start: "2026-12-28T08:00:00.000Z",
        end: "2026-12-28T10:00:00.000Z",
      },
      // Half past midnight on Tuesday in Berlin, and still Monday in UTC.
      {
        id: "ben-midnight",
        start: "2026-12-28T23:30:00.000Z",
        end: "2026-12-29T00:00:00.000Z",
        description: "Night shift",
        projectId: "inside",
        billable: false,
        tags: ["late"],
      },
    ]),
    cora: await bench.sheetFor(driveId, CORA, [
      {
        id: "cora-monday-1",
        start: "2026-12-28T08:00:00.000Z",
        end: "2026-12-28T09:00:00.000Z",
      },
    ]),
  };
});

/** A question to a bot of `owner`, by the first of the others or by themselves. */
const chat = (
  owner: string,
  others: string[] = [],
  more: Partial<BotContext> = {},
): BotContext => ({
  driveId,
  types: null,
  readers: [owner, ...others],
  now: NOW,
  signal: new AbortController().signal,
  ask: (subgraph, query, variables = {}) => {
    expect(subgraph).toBe("time-tracking");
    return bench.ask(query, variables, owner);
  },
  names: () => Promise.resolve(new Map([[BEN, "benny"]])),
  memory: new Map(),
  ...more,
});

const look = async (name: string, args: object, ctx: BotContext) => {
  const tool = offer.tools.find((one) => one.name === name)!;
  const { text, documents } = await tool.run({ ...args }, ctx);
  expect(text).not.toMatch(/0x[0-9a-f]{40}/i);
  const told = JSON.parse(text);
  // As an answer: an error would count as a breakdown.
  if (told.refused) throw new Error(told.refused);
  return { told, documents: documents.map((one) => one.id) };
};
const changeNamed = (name: string) =>
  offer.changes.find((one) => one.name === name)!;

/** Has a bot propose a change, and carries it out as its owner. */
async function propose(name: string, args: object, ctx: BotContext) {
  const change = changeNamed(name);
  const plan = await change.plan({ ...args }, ctx);
  // The same is worked out once more when somebody says yes.
  expect(await change.plan({ ...args }, { ...ctx, memory: new Map() })).toEqual(
    plan,
  );
  return {
    plan,
    may: (who: string) => change.may!(who, plan.todo, ctx),
    carryOut: () =>
      change.run(JSON.parse(JSON.stringify(plan.todo)), {
        ...ctx,
        change: ctx.ask,
        by: { bot: "Powpow", owner: "Olive", asker: "Ben", decided: "Ben" },
        changeId: "1",
      }),
  };
}

describe("looking", () => {
  it("tells an admin about everybody, with days as people there mean them", async () => {
    const { told, documents } = await look(
      "time_report",
      { by: "person", from: "2026-12-29" },
      chat(OLIVE, [], { asker: BEN, readers: [OLIVE] }),
    );
    expect(told).toMatchObject({
      timeZone: "Europe/Berlin",
      today: "Tue 2026-12-29",
      total: { time: "0:30:00" },
      groups: [{ name: "Ben Hill", time: "0:30:00", share: "100%" }],
    });
    expect(documents).toContain(sheets.ben);
  });

  it("adds up by project, client, day and tag, and tells an admin the worth", async () => {
    const by = async (by: string) =>
      (await look("time_report", { by }, chat(OLIVE))).told;
    expect(await by("project")).toMatchObject({
      whose: expect.stringContaining("everybody") as string,
      total: { time: "3:30:00", billable: "3:00:00", worth: "€300.00" },
      groups: [{ name: "Website" }, { name: "Inside" }],
    });
    expect((await by("client")).groups[0]).toMatchObject({ name: "Aurora" });
    expect((await by("day")).groups[0]).toMatchObject({
      name: "Mon 2026-12-28",
    });
    expect((await by("tag")).groups).toMatchObject([
      { name: "No tag" },
      { name: "late", time: "0:30:00" },
    ]);
  });

  it("tells an employee who asks an admin's bot only their own time", async () => {
    const ctx = chat(OLIVE, [BEN]);
    const { told, documents } = await look("time_report", {}, ctx);
    expect(told.total).toEqual({ time: "2:30:00", billable: "2:00:00" });
    expect(documents).not.toContain(sheets.cora);
    await expect(look("time_entries", { person: "Cora" }, ctx)).rejects.toThrow(
      "Not everybody who reads this chat may see the time of Cora Lake.",
    );
    const { team } = (await look("time_overview", {}, ctx)).told;
    expect(team).toMatchObject([
      { name: "Olive Stone", role: "Admin" },
      { name: "Ben Hill", thisWeek: "2:30:00", today: "0:30:00" },
      {
        name: "Cora Lake",
        time: expect.stringContaining("not for everybody") as string,
      },
    ]);
  });

  it("never tells more than the bot's owner may see", async () => {
    const ctx = chat(BEN, [OLIVE], { asker: OLIVE });
    const { told } = await look("time_report", {}, ctx);
    expect(told.total.time).toBe("2:30:00");
    expect(told.total.worth).toBeUndefined();
    await expect(
      look("time_entries", { person: "Olive" }, ctx),
    ).rejects.toThrow("Whoever this bot belongs to may not see");
  });

  it("tells nothing to somebody outside the team", async () => {
    const { told } = await look("time_report", {}, chat(OLIVE, [STRANGER]));
    expect(told.total.time).toBe("0:00:00");
  });

  it("knows people by the names of the team and of the chat", async () => {
    const timeOf = async (person: string, more?: Partial<BotContext>) =>
      (await look("time_report", { person }, chat(OLIVE, [], more))).told;
    for (const name of ["Ben Hill", "ben", "Benny"])
      expect(await timeOf(name)).toMatchObject({ whose: "Ben Hill" });
    expect(await timeOf("me", { asker: CORA })).toMatchObject({
      whose: "Cora Lake",
    });
    await expect(timeOf("me")).rejects.toThrow("who is asking");
    await expect(timeOf("Dan")).rejects.toThrow("Nobody in the team");
  });

  it("tells whoever asks for their own time in a channel, and only that", async () => {
    const ctx = chat(OLIVE, [BEN, CORA], { asker: BEN });
    const { told } = await look("time_report", { person: "me" }, ctx);
    expect(told.total).toEqual({ time: "2:30:00", billable: "2:00:00" });
    await expect(look("time_report", { person: "Cora" }, ctx)).rejects.toThrow(
      "Not everybody",
    );
  });

  it("refuses what isn't open to the bot or isn't there, in words for people", async () => {
    await expect(
      look("time_overview", {}, chat(OLIVE, [], { types: [] })),
    ).rejects.toThrow("isn’t open to this bot");
    await expect(
      look("time_report", { project: "Moon" }, chat(OLIVE)),
    ).rejects.toThrow("There are: Website, Inside.");
    await expect(
      look("time_report", { from: "yesterday" }, chat(OLIVE)),
    ).rejects.toThrow("has to be a day");
    await expect(
      look(
        "time_report",
        { from: "2026-02-01", to: "2026-02-30" },
        chat(OLIVE),
      ),
    ).rejects.toThrow("has to be a day");
  });

  it("cleans the documents for other readers in the same way", async () => {
    const record = (id: string) => ({ id, type: "", name: "", state: {} });
    const all = [record(sheets.ben), record(sheets.cora), record("else")];
    const forAdmin = await offer.clean(all, chat(OLIVE));
    expect(forAdmin.map((one) => one.name)).toEqual([
      "Timesheet of Ben Hill",
      "Timesheet of Cora Lake",
    ]);
    expect(JSON.stringify(forAdmin)).not.toMatch(/0x[0-9a-f]{4}/i);
    const forBen = await offer.clean(all, chat(OLIVE, [BEN]));
    expect(forBen.map((one) => one.id)).toEqual([sheets.ben]);
  });

  it("still answers after a chat had it clean one kind of document", async () => {
    const ctx = chat(OLIVE, [], { types: ["powerhouse/timesheet"] });
    const one = { id: sheets.ben, type: "", name: "", state: {} };
    expect(await offer.clean([one], ctx)).toEqual([]);
    const both = ["powerhouse/timesheet", "powerhouse/timetracking-workspace"];
    const { told } = await look(
      "time_report",
      { person: "Ben" },
      { ...ctx, types: both },
    );
    expect(told.total.time).toBe("2:30:00");
  });
});

describe("changing", () => {
  const sheetOf = async (owner: string) =>
    (await bench.seen(driveId, OLIVE))!.sheets.find(
      (one) => one.ownerAddress === owner,
    )!;

  it("adds an employee's own time through an admin's bot", async () => {
    const ctx = chat(OLIVE, [BEN]);
    const { plan, may, carryOut } = await propose(
      "time_add_entry",
      {
        person: "Ben",
        day: "2026-12-29",
        from: "14:00",
        duration: "1h 30m",
        project: "website",
        description: "Homepage",
      },
      ctx,
    );
    expect(plan).toMatchObject({
      title: "Add 1:30:00 for Ben Hill",
      lines: [
        { label: "Description", after: "Homepage" },
        { label: "Project", after: "Website" },
        { label: "Billable", after: "Yes" },
        { label: "From", after: "Tue 2026-12-29 14:00" },
        { label: "To", after: "Tue 2026-12-29 15:30" },
        { label: "Time zone", after: "Europe/Berlin" },
      ],
      touches: [sheets.ben],
    });
    // Ben for himself, Olive as an admin, and nobody else.
    expect(await Promise.all([BEN, OLIVE, CORA].map(may))).toEqual([
      true,
      true,
      false,
    ]);
    const done = await carryOut();
    expect(done.documents[0]!.id).toBe(sheets.ben);
    expect((await sheetOf(BEN)).entries.at(-1)).toMatchObject({
      start: "2026-12-29T13:00:00.000Z",
      end: "2026-12-29T14:30:00.000Z",
      projectId: "website",
      billable: true,
    });
  });

  it("doesn't let an employee change somebody else's time", async () => {
    await expect(
      propose("time_start_timer", { person: "Cora" }, chat(OLIVE, [BEN])),
    ).rejects.toThrow("Not everybody");
    // In a chat of only admins, the right is still asked for by person.
    const { may } = await propose(
      "time_start_timer",
      { person: "Cora" },
      chat(OLIVE),
    );
    expect(await may(BEN)).toBe(false);
    expect(await may(CORA)).toBe(true);
    // Whom the Switchboard only lets look can't change it through a bot either.
    bench.onlookers.add(CORA);
    expect(await may(CORA)).toBe(false);
    bench.onlookers.delete(CORA);
  });

  it("starts and stops a timer, and makes a sheet where there is none", async () => {
    const ctx = chat(OLIVE);
    const start = await propose(
      "time_start_timer",
      { person: "Olive", description: "Plans" },
      ctx,
    );
    expect(start.plan.touches).toEqual([driveId]);
    await start.carryOut();
    expect((await sheetOf(OLIVE)).running).toMatchObject({
      description: "Plans",
    });
    const again = chat(OLIVE);
    const stop = await propose("time_stop_timer", { person: "Olive" }, again);
    await stop.carryOut();
    expect(await sheetOf(OLIVE)).toMatchObject({
      running: null,
      entries: [{ description: "Plans" }],
    });
    await expect(
      propose("time_stop_timer", { person: "Olive" }, chat(OLIVE)),
    ).rejects.toThrow("has no running timer");
  });

  it("changes and deletes the entry that is meant", async () => {
    const { told } = await look(
      "time_entries",
      { person: "Ben", search: "design" },
      chat(OLIVE),
    );
    const entry = told.entries[0].ref as string;
    expect(told.entries).toMatchObject([
      { day: "Mon 2026-12-28", from: "09:00", to: "11:00" },
    ]);
    const change = await propose(
      "time_change_entry",
      { person: "Ben", entry, to: "10:30", project: "none" },
      chat(OLIVE),
    );
    expect(change.plan.lines).toEqual([
      { label: "Project", before: "Website", after: "None" },
      { label: "Billable", before: "Yes", after: "No" },
      {
        label: "To",
        before: "Mon 2026-12-28 11:00",
        after: "Mon 2026-12-28 10:30",
      },
      { label: "Time", before: "2:00:00", after: "1:30:00" },
      { label: "Time zone", after: "Europe/Berlin" },
    ]);
    await change.carryOut();
    expect((await sheetOf(BEN)).entries[0]).toMatchObject({
      start: "2026-12-28T08:00:00.000Z",
      end: "2026-12-28T09:30:00.000Z",
      projectId: null,
      billable: false,
    });
    const gone = await propose(
      "time_delete_entry",
      { person: "Ben", entry },
      chat(OLIVE),
    );
    await gone.carryOut();
    expect((await sheetOf(BEN)).entries).toHaveLength(1);
    await expect(
      propose("time_delete_entry", { person: "Ben", entry }, chat(OLIVE)),
    ).rejects.toThrow("no entry with that ref");
  });

  it("asks for what is missing, and refuses what can't be", async () => {
    const add = (args: object) =>
      propose(
        "time_add_entry",
        { person: "Ben", day: "2026-12-29", from: "09:00", ...args },
        chat(OLIVE),
      );
    await expect(add({})).rejects.toThrow("It needs an end or a duration.");
    await expect(add({ duration: "long" })).rejects.toThrow(
      "A duration is written",
    );
    await expect(add({ from: "9 am", to: "10:00" })).rejects.toThrow(
      "has to be a time",
    );
    await expect(add({ from: "18:00", to: "19:00" })).rejects.toThrow(
      "hasn’t happened yet",
    );
    // Over midnight.
    expect(
      (await add({ day: "2026-12-28", from: "23:00", to: "01:00" })).plan.title,
    ).toBe("Add 2:00:00 for Ben Hill");
    // The same time twice is no whole day.
    await expect(
      add({ day: "2026-12-28", from: "14:00", to: "14:00" }),
    ).rejects.toThrow("would end before it starts");
    // An end that is still to come: tomorrow at 13:00, or in an hour.
    for (const times of [
      { from: "14:00", to: "13:00" },
      { from: "15:00", duration: "2h" },
    ])
      await expect(add(times)).rejects.toThrow("hasn’t happened yet");
    await expect(add({ day: "2026-11-31", to: "10:00" })).rejects.toThrow(
      "It needs a day",
    );
  });

  it("keeps what isn't meant of an entry to the second, and can empty its words", async () => {
    const id = "cora-seconds";
    await bench.write(
      sheets.cora,
      Timesheet.actions.addEntry({
        id,
        description: "Calls",
        start: "2026-12-28T10:00:10.000Z",
        end: "2026-12-28T11:00:45.000Z",
        billable: false,
        tags: [],
      }),
    );
    const change = (args: object) =>
      propose(
        "time_change_entry",
        { person: "Cora", entry: id.slice(0, 8), ...args },
        chat(OLIVE),
      );
    await expect(change({ to: "12:00" })).rejects.toThrow("like that already");
    await expect(change({ to: "11:00" })).rejects.toThrow("end before");
    // The day it is on already moves nothing.
    const { plan } = await change({ day: "2026-12-28", from: "11:30" });
    expect(plan.lines).toMatchObject([
      { label: "From", after: "Mon 2026-12-28 11:30" },
      { label: "Time", after: "0:30:45" },
      { label: "Time zone" },
    ]);
    const emptied = await change({ description: "" });
    expect(emptied.plan.lines).toEqual([
      { label: "Description", before: "Calls", after: "None" },
    ]);
    await emptied.carryOut();
    expect(
      (await sheetOf(CORA)).entries.find((one) => one.id === id),
    ).toMatchObject({ description: "", end: "2026-12-28T11:00:45.000Z" });
  });

  it("tells the entries of one import apart", async () => {
    const batch = "0b9c1f7e-5d1c-4c6e-9a44-3c1f5a0e7b21";
    const entries = [0, 1, 11].map((i) => ({
      id: `${batch}-e${i}`,
      description: `Import ${i}`,
      start: `2026-12-28T1${i % 10}:00:00.000Z`,
      end: `2026-12-28T1${i % 10}:30:00.000Z`,
      projectId: null,
      billable: false,
      tags: [],
    }));
    await bench.write(sheets.cora, Timesheet.actions.addEntries({ entries }));
    const { told } = await look(
      "time_entries",
      { person: "Cora", search: "Import 1" },
      chat(OLIVE),
    );
    const refs = told.entries.map((one: { ref: string }) => one.ref);
    expect(refs.toSorted()).toEqual(["0b9c1f7e-e1", "0b9c1f7e-e11"]);
    const { plan } = await propose(
      "time_delete_entry",
      { person: "Cora", entry: "0b9c1f7e-e1" },
      chat(OLIVE),
    );
    expect(plan.title).toBe("Delete “Import 1” of Cora Lake");
  });
});
