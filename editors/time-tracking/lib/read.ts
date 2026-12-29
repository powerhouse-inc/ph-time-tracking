/** The drive's documents as the app knows them. */
import type { PHDocument } from "document-model";
import { Timesheet, type TimesheetState } from "document-models/timesheet";
import {
  TimetrackingWorkspace,
  type WorkspaceState,
} from "document-models/timetracking-workspace";

type Docs = readonly PHDocument[];

export type Workspace = {
  id: string;
  currency: string;
  otherNames?: ReadonlyMap<string, string>;
} & WorkspaceState;
export type Sheet = { id: string } & TimesheetState;

export interface Person {
  /** In lower case. */
  address: string;
  name: string;
}

export function readWorkspace(documents: Docs): Workspace | undefined {
  const document = documents.find((d) =>
    TimetrackingWorkspace.utils.isDocumentOfType(d),
  );
  if (!document) return undefined;
  const { global } = document.state;
  return {
    ...global,
    id: document.header.id,
    currency: global.currency ?? "USD",
  };
}

export const readSheets = (documents: Docs): Sheet[] =>
  documents
    .filter((d) => Timesheet.utils.isDocumentOfType(d))
    .map((d) => ({ id: d.header.id, ...d.state.global }));
