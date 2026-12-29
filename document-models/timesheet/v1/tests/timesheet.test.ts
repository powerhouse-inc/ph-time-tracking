import { Timesheet } from "document-models/timesheet";
import type { Action } from "document-model";
import { describe, expect, it } from "vitest";

const { actions, reducer, utils } = Timesheet;
const at = (clock: string) => `2026-06-13T${clock}:00.000Z`;
const entry = {
  id: "e1",
  description: "Coding",
  projectId: "p1",
  start: at("09:00"),
  end: at("10:00"),
  billable: true,
  tags: ["dev"],
};
const { end: _end, ...timer } = entry;

/** The state after some actions, and the error of the last one. */
function after(...steps: Action[]) {
  const document = steps.reduce(
    (doc, step) => reducer(doc, step),
    utils.createDocument(),
  );
  return {
    ...document.state.global,
    error: document.operations.global.at(-1)?.error,
  };
}

describe("a timesheet", () => {
  it("starts empty", () => {
    const document = utils.createDocument();
    expect(utils.isDocumentOfType(document)).toBe(true);
    expect(document.state.global).toEqual({
      ownerAddress: null,
      timeZone: null,
      entries: [],
      running: null,
    });
  });

  it("belongs to one person", () => {
    expect(after(actions.setOwner({ ownerAddress: "0xabc" }))).toMatchObject({
      ownerAddress: "0xabc",
    });
  });

  it("knows where that person works", () => {
    expect(
      after(actions.setTimeZone({ timeZone: "Europe/Berlin" })),
    ).toMatchObject({ timeZone: "Europe/Berlin" });
  });
});

describe("the timer", () => {
  it("becomes an entry when it is stopped", () => {
    const { running, entries } = after(
      actions.startTimer(timer),
      actions.stopTimer({ end: entry.end }),
    );
    expect(running).toBeNull();
    expect(entries).toEqual([entry]);
  });

  it("can start with nothing but a time", () => {
    const { running } = after(
      actions.startTimer({
        id: "t",
        description: "",
        start: at("09:00"),
        billable: false,
        tags: [],
      }),
    );
    expect(running).toMatchObject({ description: "", projectId: null });
  });

  it("runs only once", () => {
    const { running, error } = after(
      actions.startTimer(timer),
      actions.startTimer({ ...timer, id: "e2" }),
    );
    expect(running?.id).toBe("e1");
    expect(error).toMatch(/already running/);
  });

  it("changes while it runs; what is left out stays", () => {
    const { running } = after(
      actions.startTimer(timer),
      actions.updateTimer({ description: "Review", start: at("08:30") }),
      actions.updateTimer({ projectId: null, billable: false, tags: [] }),
    );
    expect(running).toEqual({
      id: "e1",
      description: "Review",
      projectId: null,
      start: at("08:30"),
      billable: false,
      tags: [],
    });
  });

  it("does not end before it started", () => {
    const { running, error } = after(
      actions.startTimer(timer),
      actions.stopTimer({ end: at("08:00") }),
    );
    expect(running?.id).toBe("e1");
    expect(error).toMatch(/after start/);
  });

  it("leaves nothing when it is discarded", () => {
    expect(
      after(actions.startTimer(timer), actions.discardTimer({})),
    ).toMatchObject({ running: null, entries: [] });
  });

  it.each([
    actions.updateTimer({ description: "x" }),
    actions.stopTimer({ end: entry.end }),
    actions.discardTimer({}),
  ])("has to run for $type", (action) => {
    expect(after(action).error).toMatch(/No timer is running/);
  });
});

describe("an entry", () => {
  it("is added, changed and deleted", () => {
    expect(after(actions.addEntry(entry)).entries).toEqual([entry]);
    expect(
      after(
        actions.addEntry(entry),
        actions.updateEntry({
          id: "e1",
          description: "",
          projectId: null,
          start: at("11:00"),
          end: at("12:00"),
          billable: false,
          tags: ["call"],
        }),
      ).entries,
    ).toEqual([
      {
        id: "e1",
        description: "",
        projectId: null,
        start: at("11:00"),
        end: at("12:00"),
        billable: false,
        tags: ["call"],
      },
    ]);
    expect(
      after(actions.addEntry(entry), actions.deleteEntry({ id: "e1" })).entries,
    ).toEqual([]);
  });

  it("keeps what a change leaves out", () => {
    expect(
      after(
        actions.addEntry(entry),
        actions.updateEntry({ id: "e1", description: "Review" }),
      ).entries,
    ).toEqual([{ ...entry, description: "Review" }]);
  });

  it("has an id of its own and doesn't end before it starts", () => {
    const twice = after(actions.addEntry(entry), actions.addEntry(entry));
    expect(twice.entries).toHaveLength(1);
    expect(twice.error).toMatch(/already exists/);
    expect(
      after(actions.addEntry({ ...entry, end: at("08:00") })).error,
    ).toMatch(/after start/);
    const moved = after(
      actions.addEntry(entry),
      actions.updateEntry({ id: "e1", description: "x", end: at("08:00") }),
    );
    expect(moved.error).toMatch(/after start/);
    expect(moved.entries).toEqual([entry]);
  });

  it("has to exist to be changed or deleted", () => {
    expect(after(actions.updateEntry({ id: "no" })).error).toMatch(/not found/);
    expect(after(actions.deleteEntry({ id: "no" })).error).toMatch(/not found/);
  });
});

describe("entry batches", () => {
  const other = { ...entry, id: "e2", projectId: undefined };
  it("adds and removes just the given entries without disturbing a timer", () => {
    const add = actions.addEntries({ entries: [entry, other] });
    expect(after(add).entries).toEqual([entry, { ...other, projectId: null }]);
    expect(
      after(
        actions.startTimer({ ...timer, id: "running" }),
        add,
        actions.deleteEntries({ ids: ["e2", "gone"] }),
      ),
    ).toMatchObject({
      entries: [entry],
      running: { id: "running" },
    });
  });
  it("checks every id and time before adding anything", () => {
    for (const bad of [entry, other, { ...other, id: "running" }]) {
      const result = after(
        actions.addEntry(entry),
        actions.startTimer({ ...timer, id: "running" }),
        actions.addEntries({ entries: [other, bad] }),
      );
      expect(result.error).toMatch(/already exists/);
      expect(result.entries).toEqual([entry]);
    }
    const result = after(
      actions.addEntries({ entries: [entry, { ...other, end: at("08:00") }] }),
    );
    expect(result.error).toMatch(/after start/);
    expect(result.entries).toEqual([]);
  });
  it("checks a batch against a large sheet", () => {
    const entries = Array.from({ length: 10000 }, (_, i) => ({
      ...entry,
      id: String(i),
    }));
    const result = after(
      actions.addEntries({ entries }),
      actions.addEntries({ entries: [entry, entries[9999]] }),
    );
    expect(result.entries).toHaveLength(10000);
    expect(result.error).toMatch(/already exists/);
  });
});
