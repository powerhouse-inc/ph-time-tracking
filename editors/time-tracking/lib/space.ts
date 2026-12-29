/** What the open drive holds, as the views need it, and who is looking at it. */
import { useUser } from "@powerhousedao/reactor-browser";
import type { TimeEntry } from "document-models/timesheet";
import { useEffect, useMemo, useRef } from "react";
import { useDriveDocuments, useDriveWritable } from "../data/drive-data.js";
import { setTimeZone, timeLog, type TimeLog } from "./api.js";
import { sameAddress, shortAddress } from "./address.js";
import {
  readSheets,
  readWorkspace,
  type Person,
  type Sheet,
  type Workspace,
} from "./read.js";
import { rowsOf, type Row } from "./report.js";
import { rightsIn, type Rights } from "./roles.js";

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

export function useRights(): Rights {
  return rightsIn(useWorkspace(), useMe()?.address);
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

/** Keeps the time zone on the person's own sheet: bots and webhooks tell hours by it. */
export function useTimeZoneNoted() {
  const me = useMe();
  const writable = useDriveWritable();
  const sheet = useSheets().find((s) =>
    sameAddress(s.ownerAddress, me?.address),
  );
  const id = sheet?.id;
  const noted = sheet?.timeZone;
  const isNoted = useRef(false);
  useEffect(() => {
    if (!id || !writable || isNoted.current) return;
    // Once each visit: two devices in different zones would never agree.
    isNoted.current = true;
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (here && here !== noted) setTimeZone(id, here).catch(() => undefined);
  }, [id, noted, writable]);
}

/** The hours this person may see in reports: everybody's, or only their own. */
export function useRows(): Row[] {
  const sheets = useSheets();
  const workspace = useWorkspace();
  const all = useRights().manages;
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

/**
 * How the person may change someone's time: their own, or anybody's for an
 * admin. Undefined for time they may only look at.
 */
export function useLogOf(): (
  owner: Person,
  sheetId?: string,
) => TimeLog | undefined {
  const me = useMe();
  const writable = useDriveWritable();
  const { controls } = useRights();
  return (owner, sheetId) =>
    writable && (controls || owner.address === me?.address)
      ? timeLog(owner, sheetId)
      : undefined;
}
