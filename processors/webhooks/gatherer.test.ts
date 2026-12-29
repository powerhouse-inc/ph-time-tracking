import {
  createTestRelationalDb,
  operationsWithContext,
} from "@powerhousedao/shared/processors/testing";
import { expect, it } from "vitest";
import { Timesheet } from "../../document-models/timesheet/index.js";
import { TimetrackingWorkspace } from "../../document-models/timetracking-workspace/index.js";
import { Gatherer } from "./gatherer.js";
import { up } from "./migrations.js";
import type { DB } from "./schema.js";
import type { Db } from "./store.js";

it("remembers imports for later changes and forgets undo without sending news", async () => {
  const local = createTestRelationalDb();
  try {
    const store = await local.createNamespace<DB>("hooks");
    await up(store);
    const db = store as unknown as Db;
    await db
      .insertInto("webhooks")
      .values({
        id: "hook",
        drive_id: "drive",
        name: "Office",
        address_sealed: "",
        host: "",
        form: "JSON",
        events: "[]",
        paused: false,
        made_by: "admin",
        created_at: new Date(),
        active_since: new Date(),
        left_out: 0,
      })
      .execute();
    const gatherer = new Gatherer(
      db,
      { driveOf: () => Promise.resolve("drive") },
      Date.now,
    );
    const { actions, reducer, utils } = Timesheet;
    let doc = utils.createDocument();
    async function apply(action: Parameters<typeof reducer>[1]) {
      doc = reducer(doc, action);
      const last = operationsWithContext(doc, ["global"]).at(-1)!;
      await gatherer.onOperations([
        {
          ...last,
          context: {
            ...last.context,
            resultingState: JSON.stringify(doc.state),
          },
        },
      ]);
    }
    const news = () => db.selectFrom("news").select("happened").execute();
    const known = () => db.selectFrom("entries").select("known").execute();
    const entry = {
      id: "e",
      description: "First",
      projectId: null,
      start: "2025-01-01T10:00:00Z",
      end: "2025-01-01T11:00:00Z",
      billable: false,
      tags: [],
    };
    await apply(actions.setOwner({ ownerAddress: "ada" }));
    await apply(
      actions.addEntries({ entries: [entry, { ...entry, id: "f" }] }),
    );
    expect(await known()).toHaveLength(2);
    expect(await news()).toEqual([]);
    await apply(actions.updateEntry({ id: "e", description: "Second" }));
    expect(JSON.parse((await news())[0].happened)).toMatchObject({
      steps: ["changed"],
      before: entry,
    });
    await apply(actions.deleteEntries({ ids: ["e"] }));
    expect(await news()).toEqual([]);
    expect(
      (await known()).map((row) => JSON.parse(row.known) as unknown),
    ).toEqual([{ ...entry, id: "f" }]);
  } finally {
    await local.destroy();
  }
});

it("tells of somebody new once, and of somebody who comes back as that", async () => {
  const local = createTestRelationalDb();
  try {
    const store = await local.createNamespace<DB>("hooks");
    await up(store);
    const db = store as unknown as Db;
    await db
      .insertInto("webhooks")
      .values({
        id: "hook",
        drive_id: "drive",
        name: "Office",
        address_sealed: "",
        host: "",
        form: "JSON",
        events: "[]",
        paused: false,
        made_by: "admin",
        created_at: new Date(),
        active_since: new Date(),
        left_out: 0,
      })
      .execute();
    const gatherer = new Gatherer(
      db,
      { driveOf: () => Promise.resolve("drive") },
      Date.now,
    );
    const { actions, reducer, utils } = TimetrackingWorkspace;
    let doc = utils.createDocument();
    async function apply(...given: Parameters<typeof reducer>[1][]) {
      for (const action of given) {
        doc = reducer(doc, action);
        const last = operationsWithContext(doc, ["global"]).at(-1)!;
        const resultingState = JSON.stringify(doc.state);
        await gatherer.onOperations([
          { ...last, context: { ...last.context, resultingState } },
        ]);
      }
    }
    const told = async () => {
      const rows = await db.selectFrom("news").select("happened").execute();
      await db.deleteFrom("news").execute();
      return rows.map(
        (row) => (JSON.parse(row.happened) as { did: string }).did,
      );
    };
    const active = () => actions.updateMember({ id: "ben", status: "ACTIVE" });
    await apply(
      actions.addMember({ id: "ben", name: "Ben", role: "MEMBER" }),
      active(),
    );
    expect(await told()).toEqual(["added to the team:"]);
    await apply(actions.updateMember({ id: "ben", status: "ARCHIVED" }));
    expect(await told()).toEqual(["removed from the team:"]);
    await apply(active());
    expect(await told()).toEqual(["brought back to the team:"]);
  } finally {
    await local.destroy();
  }
});
