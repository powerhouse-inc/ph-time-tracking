/**
 * A drive's space as one caller may see it. The Switchboard decides which
 * documents they may open; their role in the team decides whose time in them is
 * theirs to see, as it does in the app.
 */
import {
  AuthorizationPolicy,
  type BaseSubgraph,
} from "@powerhousedao/reactor-api";
import type { PagedResults } from "@powerhousedao/reactor";
import type { PHDocument } from "document-model";
import { GraphQLError } from "graphql";
import {
  Timesheet,
  type TimesheetState,
} from "../../document-models/timesheet/index.js";
import {
  TimetrackingWorkspace,
  type WorkspaceState,
} from "../../document-models/timetracking-workspace/index.js";
import { sameAddress } from "../../editors/time-tracking/lib/address.js";
import {
  rightsIn,
  type Rights,
} from "../../editors/time-tracking/lib/roles.js";

export type Request = Parameters<BaseSubgraph["assertCanRead"]>[1];

export interface SheetHere {
  id: string;
  state: TimesheetState;
}

export interface Space {
  driveId: string;
  /** In lower case; undefined for somebody who isn't signed in. */
  caller: string | undefined;
  rights: Rights;
  workspaceId: string;
  workspace: WorkspaceState;
  /** Everybody's for who manages, else the caller's own. */
  sheets: SheetHere[];
}

/** As many documents of a drive as are read at once. */
const PAGE = 2000;

export const refusal = (message: string, code = "FORBIDDEN") =>
  new GraphQLError(message, { extensions: { code } });

/** Null for a drive that has no space yet. */
export async function spaceIn(
  subgraph: BaseSubgraph,
  driveIdOrSlug: string,
  request: Request,
): Promise<Space | null> {
  const drive = await subgraph.assertCanRead(driveIdOrSlug, request);
  const { read } = subgraph.clientsOf(request);
  const driveId = await subgraph.resolveCanonicalDocumentId(
    drive.fetchIdentifier,
    request,
  );
  const results: PHDocument[] = [];
  let cursor: string | undefined = "";
  while (cursor !== undefined) {
    const page: PagedResults<PHDocument> = await read.find(
      { parentId: driveId },
      undefined,
      { cursor, limit: PAGE },
    );
    results.push(...page.results);
    cursor = page.nextCursor || undefined;
  }
  const setups = results.filter((document) =>
    TimetrackingWorkspace.utils.isDocumentOfType(document),
  );
  const sheets = results.filter((document) =>
    Timesheet.utils.isDocumentOfType(document),
  );
  const open = new Set<string>(
    await subgraph.filterReadableDocumentIds(
      [...setups, ...sheets].map((document) => document.header.id),
      request,
    ),
  );
  const setup = setups.find((document) => open.has(document.header.id));
  if (!setup) return null;

  const workspace = setup.state.global;
  const caller = request.user?.address.toLowerCase();
  // A server without sign-in, such as one on somebody's own computer, knows no roles.
  const isOpen =
    subgraph.authorizationService.config.policy === AuthorizationPolicy.OPEN;
  const rights = isOpen
    ? { manages: true, controls: true }
    : rightsIn(workspace, caller);
  return {
    driveId,
    caller,
    rights,
    workspaceId: setup.header.id,
    workspace,
    sheets: sheets.flatMap((document) =>
      open.has(document.header.id) &&
      (rights.manages ||
        sameAddress(document.state.global.ownerAddress, caller))
        ? [{ id: document.header.id, state: document.state.global }]
        : [],
    ),
  };
}

/** The same, for what makes no sense without a space. */
export async function theSpaceIn(
  ...where: Parameters<typeof spaceIn>
): Promise<Space> {
  const space = await spaceIn(...where);
  if (space) return space;
  throw refusal("There is no Time Tracking in this drive yet.", "NOT_FOUND");
}
