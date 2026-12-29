/**
 * Changes to somebody's time from outside the app: other tools, and bots on
 * behalf of whoever asked them. The rule is the app's own: people change their
 * own time, and admins everybody's.
 */
import {
  rejectionGraphQLError,
  type BaseSubgraph,
} from "@powerhousedao/reactor-api";
import type { Action } from "document-model";
import {
  Timesheet,
  type TimesheetState,
} from "../../document-models/timesheet/index.js";
import { sameAddress } from "../../editors/time-tracking/lib/address.js";
import { rightsIn } from "../../editors/time-tracking/lib/roles.js";
import { mayWrite } from "../../processors/webhooks/access.js";
import { noteDoer, type Doer } from "../../processors/webhooks/doer.js";
import {
  refusal,
  theSpaceIn,
  type Request,
  type SheetHere,
  type Space,
} from "./space.js";

/**
 * People change their own time, and admins everybody's; both only while the
 * Switchboard lets them write in the space.
 */
export const mayChange = async (
  who: string,
  owner: string,
  { driveId, workspace }: Pick<Space, "driveId" | "workspace">,
): Promise<boolean> =>
  (sameAddress(who, owner) || rightsIn(workspace, who).controls) &&
  (await mayWrite(driveId, who.toLowerCase()));

/** Whose time it is, and who wants it changed. */
export interface Whose {
  driveId: string;
  /** The caller's own when it is left out. */
  ownerAddress?: string | null;
  /** Whoever asked the bot that calls, if that isn't the caller. */
  askedBy?: string | null;
  /** By what means, such as "the bot Helper". */
  through?: string | null;
  /** The entry that is changed or deleted, if it is about one there is. */
  entryLocalId?: string | null;
}

export interface Details {
  description?: string | null;
  projectId?: string | null;
  billable?: boolean | null;
  tags?: readonly string[] | null;
}

const MOST_WORDS = 500;
const MOST_TAGS = 20;

const isActive = ({ status }: { status: string }) => status !== "ARCHIVED";

function detailsFor(
  { description, projectId, billable, tags }: Details,
  { workspace }: Space,
) {
  const project = workspace.projects.find((one) => one.id === projectId);
  if (projectId && !(project && isActive(project)))
    throw refusal("There is no such project.", "PROJECT_NOT_FOUND");
  return {
    ...(description != null && {
      description: description.trim().slice(0, MOST_WORDS),
    }),
    ...(projectId !== undefined && { projectId: projectId || null }),
    // Time on a project is billable if the project is, unless somebody says otherwise.
    ...((billable != null || projectId !== undefined) && {
      billable: billable ?? project?.billable ?? false,
    }),
    ...(tags && {
      tags: [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))].slice(
        0,
        MOST_TAGS,
      ),
    }),
  };
}
type Given = ReturnType<typeof detailsFor>;

const EMPTY = { description: "", projectId: null, billable: false, tags: [] };
export const newWork = (given: Given) => ({ ...EMPTY, ...given });

/** By owner: two requests that both find no sheet must not both make one. */
const turns = new Map<string, Promise<unknown>>();
function inTurn<T>(key: string, work: () => Promise<T>): Promise<T> {
  const mine = (turns.get(key) ?? Promise.resolve())
    .catch(() => undefined)
    .then(work);
  turns.set(key, mine);
  const over = () => {
    if (turns.get(key) === mine) turns.delete(key);
  };
  mine.then(over, over);
  return mine;
}

/** Who is behind the change, as the webhooks tell it. */
function doerFor({ caller, rights, workspace }: Space, whose: Whose): Doer {
  const { askedBy } = whose;
  const through = whose.through?.trim().slice(0, 100) || undefined;
  // Only an admin's bot works for others; anybody else could only name themselves.
  const mayName =
    rights.controls &&
    !!askedBy &&
    workspace.members.some(
      (one) => isActive(one) && sameAddress(one.address, askedBy),
    );
  const address = mayName ? askedBy.toLowerCase() : (caller ?? null);
  return { address, through };
}

/**
 * Changes one person's sheet, which is made if they have none. `actions` gets
 * it as it is now; what the sheet refuses is told in its own words.
 */
export async function changeTime(
  subgraph: BaseSubgraph,
  request: Request,
  whose: Whose,
  actions: (
    sheet: TimesheetState | undefined,
    details: (given: Details) => Given,
  ) => Action[],
): Promise<SheetHere> {
  const owner = (whose.ownerAddress ?? request.user?.address)?.toLowerCase();
  if (!owner) throw refusal("Say whose time it is.", "OWNER_MISSING");
  return inTurn(owner, async () => {
    const space = await theSpaceIn(subgraph, whose.driveId, request);
    const { driveId, caller, rights, workspace } = space;
    if (!sameAddress(caller, owner) && !rights.controls)
      throw refusal("Only an admin may change the time of somebody else.");
    // A bot has the rights of whoever asked it, also when its owner has more.
    const { askedBy } = whose;
    if (askedBy && !(await mayChange(askedBy, owner, space)))
      throw refusal("Whoever asked may not change this time.");
    const { entryLocalId } = whose;
    // Somebody may have two sheets, if two servers made one at the same time.
    const held = space.sheets.find(
      ({ state }) =>
        sameAddress(state.ownerAddress, owner) &&
        (!entryLocalId || state.entries.some((one) => one.id === entryLocalId)),
    );
    if (entryLocalId && !held)
      throw refusal("There is no such entry.", "ENTRY_NOT_FOUND");
    const member = workspace.members.find(
      (one) => isActive(one) && sameAddress(one.address, owner),
    );
    if (!member) throw refusal("They aren’t in the team.", "MEMBER_NOT_FOUND");
    const todo = actions(held?.state, (given) => detailsFor(given, space));
    const { read, write } = request.clients;
    let id = held?.id;
    if (id) await subgraph.assertCanWrite(id, request);
    else {
      await subgraph.assertCanWrite(driveId, request);
      const document = await read.newDocument(
        Timesheet.documentModel.global.id,
        { name: `Timesheet of ${member.name}` },
      );
      const added = await write.drives.addFile(driveId, document);
      await added.readable;
      id = added.documentId;
      todo.unshift(Timesheet.actions.setOwner({ ownerAddress: owner }));
    }
    noteDoer(
      todo.map((action) => action.id),
      doerFor(space, whose),
    );
    const done = await write.execute(id, "main", todo);
    const { job } = await done.readable;
    const refused = job.result?.actions.find((one) => one.kind !== "applied");
    if (refused) throw rejectionGraphQLError(refused);
    const document = await done.document();
    if (!Timesheet.utils.isDocumentOfType(document))
      throw refusal("The timesheet can’t be read.", "NOT_FOUND");
    return { id, state: document.state.global };
  });
}
