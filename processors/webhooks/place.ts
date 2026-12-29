/**
 * Where a document lies and who runs the space there. The server reads with its
 * own rights here, so an address that somebody wrote into a document is only
 * ever compared with, and never trusted.
 */
import type { IProcessorHostModule } from "@powerhousedao/reactor-browser";
import type { PHDocument } from "document-model";
import {
  Timesheet,
  type TimesheetState,
} from "../../document-models/timesheet/index.js";
import {
  TimetrackingWorkspace,
  type WorkspaceState,
} from "../../document-models/timetracking-workspace/index.js";
import { rightsIn } from "../../editors/time-tracking/lib/roles.js";

export interface Places {
  /** The drive that holds a document. */
  driveOf(documentId: string): Promise<string | undefined>;
  /** The setup of the space in a drive; undefined where there is none. */
  workspaceIn(driveId: string): Promise<WorkspaceState | undefined>;
  /** Undefined for one that is gone. */
  sheet(documentId: string): Promise<TimesheetState | undefined>;
}

interface Indexer {
  getIncoming(id: string, types: string[]): Promise<Edges>;
  getOutgoing(
    id: string,
    types: string[],
    paging: { cursor: string; limit: number },
  ): Promise<Edges>;
}
interface Edges {
  results: { sourceId: string; targetId: string }[];
}
interface View {
  get(id: string): Promise<PHDocument>;
}

/** Documents a drive's space can have; the setup is among the first. */
const MOST_IN_DRIVE = 2_000;

export function placesOf(module: IProcessorHostModule): Places {
  const indexer = () => module.getReadModel<Indexer>("document-indexer");
  const read = async (id: string) => {
    const view = module.getReadModel<View>("document-view");
    const document = await view.get(id).catch((error: unknown) => {
      // Any other failure is passed on, so that it is tried again.
      if (error instanceof Error && error.name === "DocumentNotFoundError")
        return undefined;
      throw error;
    });
    return document?.state.document.isDeleted ? undefined : document;
  };
  /** Of each drive, once it was found: a space keeps its setup document. */
  const setups = new Map<string, string>();
  const setupAt = async (id: string) => {
    const document = await read(id);
    return document && TimetrackingWorkspace.utils.isDocumentOfType(document)
      ? document.state.global
      : undefined;
  };
  return {
    async driveOf(documentId) {
      const { results } = await indexer().getIncoming(documentId, ["child"]);
      return results[0]?.sourceId;
    },
    async workspaceIn(driveId) {
      const known = setups.get(driveId);
      const setup = known && (await setupAt(known));
      if (setup) return setup;
      const { results } = await indexer().getOutgoing(driveId, ["child"], {
        cursor: "0",
        limit: MOST_IN_DRIVE,
      });
      for (const { targetId } of results) {
        const found = await setupAt(targetId);
        if (!found) continue;
        setups.set(driveId, targetId);
        return found;
      }
      return undefined;
    },
    async sheet(documentId) {
      const document = await read(documentId);
      return document && Timesheet.utils.isDocumentOfType(document)
        ? document.state.global
        : undefined;
    },
  };
}

/** Whether somebody may open a drive now, as the Switchboard decides it. */
export type MayOpen = (driveId: string, address: string) => Promise<boolean>;

/** Whether a webhook's maker still runs the space: a right can end any time. */
export const stillRuns = async (
  address: string,
  driveId: string,
  workspace: WorkspaceState,
  mayOpen: MayOpen,
): Promise<boolean> =>
  rightsIn(workspace, address).controls && (await mayOpen(driveId, address));
