import { AuthorizationPolicy } from "@powerhousedao/reactor-api";
import { expect, it } from "vitest";
import { Timesheet } from "../../document-models/timesheet/index.js";
import { TimetrackingWorkspace } from "../../document-models/timetracking-workspace/index.js";
import { spaceIn, type Request } from "./space.js";

it("reads a drive with more documents than one page to its end", async () => {
  const sheets = [1, 2, 3].map(() => Timesheet.utils.createDocument());
  const setup = TimetrackingWorkspace.utils.createDocument();
  const pages = [sheets.slice(0, 2), [sheets[2]], [setup]];
  const find = (_: unknown, __: unknown, { cursor }: { cursor: string }) => {
    const at = Number(cursor);
    const nextCursor = at + 1 < pages.length ? String(at + 1) : undefined;
    return Promise.resolve({ results: pages[at], nextCursor });
  };
  const subgraph = {
    assertCanRead: () => Promise.resolve({ fetchIdentifier: "drive" }),
    clientsOf: () => ({ read: { find } }),
    resolveCanonicalDocumentId: () => Promise.resolve("drive"),
    filterReadableDocumentIds: (ids: string[]) => Promise.resolve(ids),
    authorizationService: { config: { policy: AuthorizationPolicy.OPEN } },
  } as unknown as Parameters<typeof spaceIn>[0];
  const space = await spaceIn(subgraph, "drive", {} as Request);
  expect(space?.workspaceId).toBe(setup.header.id);
  expect(space?.sheets.map(({ id }) => id)).toEqual(
    sheets.map(({ header }) => header.id),
  );
});
