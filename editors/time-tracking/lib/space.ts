/** What the open drive holds, as the views need it, and who is looking at it. */
import { useUser } from "@powerhousedao/reactor-browser";
import type { TimeEntry } from "document-models/timesheet";
import { useMemo } from "react";
import { useDriveDocuments, useDriveWritable } from "../data/drive-data.js";
import { timeLog } from "./api.js";
import { sameAddress, shortAddress } from "./address.js";
import {
  readSheets,
  readWorkspace,
  type Person,
  type Sheet,
  type Workspace,
} from "./read.js";
import { rowsOf, type Row } from "./report.js";
import { managesIn } from "./roles.js";

/** Undefined for a drive that isn't set up yet. */
export function useMaybeWorkspace(): Workspace | undefined {
  const documents = useDriveDocuments();
  return useMemo(() => readWorkspace(documents), [documents]);
}

export function useWorkspace(): Workspace {
  const workspace = useMaybeWorkspace();
  if (!workspace) throw new Error("Time Tracking: the space isn't set up.");
  return workspace;
}

export function useSheets(): Sheet[] {
  const documents = useDriveDocuments();
  return useMemo(() => readSheets(documents), [documents]);
}

/** The person signed in to Connect, under the name the workspace knows them by. */
export function useMe(): Person | undefined {
  const user = useUser();
  const workspace = useMaybeWorkspace();
  const address = user?.address.toLowerCase();
  const name =
    workspace?.members.find((m) => sameAddress(m.address, address))?.name ??
    user?.ens?.name ??
    user?.profile?.username ??
    (address && shortAddress(address));
  return useMemo(
    () => (address && name ? { address, name } : undefined),
    [address, name],
  );
}

export function useCanManage(): boolean {
  const workspace = useMaybeWorkspace();
  const address = useMe()?.address;
  return !!workspace && managesIn(workspace, address);
}

/** The signed-in person's own hours, and the way to change them; undefined for someone who may only look. */
export function useMyTime() {
  const me = useMe();
  const writable = useDriveWritable();
  const sheets = useSheets();
  const sheet = sheets.find((s) => sameAddress(s.ownerAddress, me?.address));
  const id = sheet?.id;
  const log = useMemo(
    () => (me && writable ? timeLog(me, id) : undefined),
    [me, writable, id],
  );
  return {
    entries: sheet?.entries ?? NONE,
    running: sheet?.running ?? undefined,
    log,
  };
}
const NONE: TimeEntry[] = [];

/** The hours this person may see in reports: everybody's, or only their own. */
export function useRows(): Row[] {
  const sheets = useSheets();
  const workspace = useWorkspace();
  const all = useCanManage();
  const address = useMe()?.address;
  return useMemo(
    () =>
      rowsOf(
        all
          ? sheets
          : sheets.filter((s) => sameAddress(s.ownerAddress, address)),
        workspace,
      ),
    [sheets, workspace, all, address],
  );
}
