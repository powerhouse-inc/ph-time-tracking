import { ReactorBuilder, ReactorClientBuilder } from "@powerhousedao/reactor";
import {
  createReducer,
  deriveScope,
  requireStateReducer,
  type Action,
} from "document-model";
import { current, isDraft, original } from "mutative";
import { expect, it, vi } from "vitest";
import { Timesheet } from "../../index.js";
import { previous } from "./previous.js";

const { actions, reducer, utils } = Timesheet;
const timer = {
  id: "timer",
  description: "Design",
  start: "2026-06-13T09:00:00.000Z",
  billable: true,
  tags: ["dev"],
};
const early = "2026-06-13T08:00:00.000Z";
const entry = { ...timer, end: "2026-06-13T10:00:00.000Z" };

it("gives each operation a fresh Mutative base in a reactor batch and on replay", async () => {
  const type = Timesheet.documentModel.global.id;
  const reduce = requireStateReducer(reducer, type);
  const seen: { before: number; after: number }[] = [];
  const observe: typeof reduce = (state, action) => {
    const entries = state.global.entries;
    const base = original(entries);
    const result = reduce(state, action);
    if (isDraft(entries) && !isDraft(base)) {
      seen.push({ before: base.length, after: current(entries).length });
    }
    return result;
  };
  const tracked = createReducer(observe);
  const steps = ["a", "b"].map((id) => actions.addEntry({ ...entry, id }));
  const expected = [
    { before: 0, after: 1 },
    { before: 1, after: 2 },
  ];
  const doc = steps.reduce(
    (doc, step) => tracked(doc, step),
    utils.createDocument(),
  );
  expect(seen).toEqual(expected);
  seen.length = 0;
  const replay = deriveScope(doc, doc.operations.global, () => observe);
  expect(replay.document.state).toStrictEqual(doc.state);
  expect(seen).toEqual(expected);

  seen.length = 0;
  const { write, reactor } = await new ReactorClientBuilder()
    .withReactorBuilder(
      new ReactorBuilder().withDocumentModelSources([
        { ...Timesheet, reducer: tracked },
      ]),
    )
    .withCreateSignaturePolicy("legacy")
    .buildModule();
  try {
    const sheet = await write.createEmpty(type);
    await sheet.readable;
    await (
      await write.execute(sheet.documentId, "main", steps)
    ).readable;
    expect(seen).toEqual(expected);
  } finally {
    await reactor.kill().completed;
  }
});

it.each([
  actions.addEntry(entry),
  actions.addEntries({ entries: [entry] }),
  actions.updateEntry({ id: "31", tags: ["meeting"], projectId: "p" }),
  actions.deleteEntry({ id: "0" }),
  actions.deleteEntries({ ids: ["0", "1"] }),
])("does not draft the whole list for $type", (action) => {
  const entries = Array.from({ length: 32 }, (_, i) => ({
    ...entry,
    id: String(i),
  }));
  const doc = reducer(utils.createDocument(), actions.addEntries({ entries }));
  const proxies = vi.spyOn(Proxy, "revocable");
  try {
    const next = reducer(doc, action);
    expect(next.operations.global.at(-1)?.error).toBeUndefined();
    expect(proxies.mock.calls.length).toBeLessThan(entries.length);
  } finally {
    proxies.mockRestore();
  }
});

function* history(seed: number): Generator<Action> {
  const pick = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  };
  // Stopping a timer can leave two entries with the same id.
  yield actions.addEntry(entry);
  yield actions.startTimer(timer);
  yield actions.stopTimer({ end: entry.end });
  yield actions.updateEntry({ id: timer.id, description: "First" });
  yield actions.deleteEntry({ id: timer.id });
  for (let i = 0; i < 1200; i++) {
    const id = String(pick(200));
    const end = pick(8) ? entry.end : early;
    const details = {
      projectId: pick(2) ? "p" : null,
      billable: !!pick(2),
      tags: pick(2) ? ["review", String(i)] : [],
    };
    const add = { ...entry, id, ...details, end };
    switch (pick(12)) {
      case 0:
        yield actions.startTimer({ ...timer, id, ...details });
        break;
      case 1:
        yield actions.updateTimer(details);
        break;
      case 2:
        yield actions.stopTimer({ end });
        break;
      case 3:
        yield actions.discardTimer({});
        break;
      case 4:
        yield actions.deleteEntry({ id });
        break;
      case 5:
        yield actions.deleteEntries({ ids: [id, String(pick(200))] });
        break;
      case 6:
        yield actions.addEntries({
          entries: [add, { ...entry, id: String(pick(200)) }],
        });
        break;
      case 7:
      case 8:
        yield actions.updateEntry({ id, end, ...details });
        break;
      default:
        yield actions.addEntry(add);
    }
  }
}

it.each([2, 3] as const)(
  "matches 1.0.1 after every action on base reducer %i",
  (protocolVersion) => {
    let before = previous.utils.createDocument();
    let after = structuredClone(before);
    let refused = 0;
    for (const action of history(5123 + protocolVersion)) {
      before = previous.reducer(before, action, undefined, { protocolVersion });
      after = reducer(after, action, undefined, { protocolVersion });
      const operation = after.operations.global.at(-1)!;
      if (operation.error) refused++;
      expect(after.state).toStrictEqual(before.state);
      expect(operation).toStrictEqual(before.operations.global.at(-1));
    }
    expect(refused).toBeGreaterThan(0);
  },
);
