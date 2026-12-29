/** What the open drive holds, as the views need it, and who is looking at it. */
import { useUser } from "@powerhousedao/reactor-browser";
import type { TimeEntry } from "document-models/timesheet";
import type { Project } from "document-models/timetracking-workspace";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  useDriveDocuments,
  useDriveWritable,
  useServerDrive,
  useWriteConfirmed,
} from "../data/drive-data.js";
import { APP_ICON, isIconDue } from "./app-icon.js";
import {
  setIcon,
  setTimeZone,
  timeLog,
  workspaceApi,
  type TimeLog,
} from "./api.js";
import { sameAddress, shortAddress } from "./address.js";
import {
  readSheets,
  readWorkspace,
  type Person,
  type Sheet,
  type Workspace,
} from "./read.js";
import { namedWorkspace, namesToSave, type NamedWorkspace } from "./names.js";
import { tidy } from "./renown.js";
import { useNames, useProfileName } from "./use-profiles.js";
import { rowsOf, type Row } from "./report.js";
import { rightsIn, type Rights } from "./roles.js";

/** The drive's workspace; undefined for one that isn't set up yet. */
export function useMaybeWorkspace(): Workspace | undefined {
  const documents = useDriveDocuments();
  return useMemo(() => readWorkspace(documents), [documents]);
}

/** The person signed in to Connect, under the name the workspace knows them by. */
export function usePerson(workspace?: Workspace): Person | undefined {
  const user = useUser();
  const address = user?.address.toLowerCase();
  const renown = useProfileName(address);
  const name =
    workspace?.members.find((m) => sameAddress(m.address, address))?.name ??
    workspace?.otherNames?.get(address ?? "") ??
    renown ??
    tidy(user?.ens?.name) ??
    tidy(user?.profile?.username) ??
    (address && shortAddress(address));
  return useMemo(
    () => (address && name ? { address, name } : undefined),
    [address, name],
  );
}

interface Space {
  workspace: NamedWorkspace;
  projects: ReadonlyMap<string, Project>;
  sheets: Sheet[];
  me: Person | undefined;
  /** The timesheet of the person signed in. */
  mine: Sheet | undefined;
  rights: Rights;
  writable: boolean;
}

const SpaceContext = createContext<Space | undefined>(undefined);

/** Reads the drive once for everything on the screen. */
export function SpaceProvider({
  workspace: stored,
  children,
}: {
  workspace: Workspace;
  children: ReactNode;
}) {
  const documents = useDriveDocuments();
  const writable = useDriveWritable();
  const address = useUser()?.address.toLowerCase();
  const rights = useMemo(() => rightsIn(stored, address), [stored, address]);
  const sheets = useMemo(() => readSheets(documents), [documents]);
  const owners = useMemo(
    () =>
      rights.manages
        ? sheets.flatMap((s) => s.ownerAddress?.toLowerCase() ?? [])
        : [address ?? ""],
    [sheets, rights.manages, address],
  );
  const addresses = useMemo(
    () =>
      stored.members.map((m) => m.address?.toLowerCase() ?? "").concat(owners),
    [stored, owners],
  );
  const names = useNames(addresses);
  const workspace = useMemo(
    () => namedWorkspace(stored, names, owners),
    [stored, names, owners],
  );
  const me = usePerson(workspace);
  useSaveNames(stored, workspace, rights.controls);
  const space = useMemo(
    (): Space => ({
      workspace,
      projects: new Map(workspace.projects.map((p) => [p.id, p])),
      sheets,
      me,
      mine: sheets.find((s) => sameAddress(s.ownerAddress, me?.address)),
      rights,
      writable,
    }),
    [workspace, sheets, me, writable, rights],
  );
  return <SpaceContext value={space}>{children}</SpaceContext>;
}

function useSaveNames(
  stored: Workspace,
  shown: NamedWorkspace,
  controls: boolean,
) {
  const writable = useWriteConfirmed();
  const sent = useRef(new Map<string, string>());
  useEffect(() => {
    const save = () => {
      if (document.hidden) return;
      const due = namesToSave(stored, shown, controls, writable, sent.current);
      for (const { id, name } of due)
        workspaceApi
          .updateMember(stored.id, id, { name })
          .catch(() => undefined);
    };
    save();
    document.addEventListener("visibilitychange", save);
    return () => document.removeEventListener("visibilitychange", save);
  }, [stored, shown, controls, writable]);
}

function useSpace(): Space {
  const space = use(SpaceContext);
  if (!space) throw new Error("Time Tracking: the space isn't set up.");
  return space;
}

export const useWorkspace = () => useSpace().workspace;
export const useSheets = () => useSpace().sheets;
export const useMe = () => useSpace().me;
export const useRights = () => useSpace().rights;

/** Finds the project an entry is for; undefined for one without, or when it is gone. */
export function useProjectOf() {
  const { projects } = useSpace();
  return ({ projectId }: Pick<TimeEntry, "projectId">) =>
    projects.get(projectId ?? "");
}

const NONE: TimeEntry[] = [];

/** The signed-in person's own hours, and the way to change them; undefined for someone who may only look. */
export function useMyTime() {
  const { me, mine, writable } = useSpace();
  const id = mine?.id;
  const log = useMemo(
    () => (me && writable ? timeLog(me, id) : undefined),
    [me, writable, id],
  );
  return {
    entries: mine?.entries ?? NONE,
    running: mine?.running ?? undefined,
    log,
  };
}

/** Keeps the time zone on the person's own sheet: bots and webhooks tell hours by it. */
export function useTimeZoneNoted() {
  const { mine, writable } = useSpace();
  const id = mine?.id;
  const noted = mine?.timeZone;
  const isNoted = useRef(false);
  useEffect(() => {
    if (!id || !writable || isNoted.current) return;
    // Once each visit: two devices in different zones would never agree.
    isNoted.current = true;
    const here = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (here && here !== noted) setTimeZone(id, here).catch(() => undefined);
  }, [id, noted, writable]);
}

/**
 * Gives the space's tile in Connect the app's sign: once an admin opens it, or
 * before it is set up, whoever is about to do that.
 */
export function useAppIcon(runsIt: boolean) {
  const writable = useDriveWritable();
  const drive = useServerDrive();
  const id = drive?.id;
  const isDue = !!drive && writable && runsIt && isIconDue(drive.icon);
  useEffect(() => {
    if (id && isDue) setIcon(id, APP_ICON).catch(() => undefined);
  }, [id, isDue]);
}

/** The sheets this person may read: everybody's, or only their own. */
export function useReadable(): Sheet[] {
  const { sheets, mine, rights } = useSpace();
  return useMemo(
    () => (rights.manages ? sheets : mine ? [mine] : []),
    [sheets, mine, rights.manages],
  );
}

/** The hours of those sheets, newest first. */
export function useRows(): Row[] {
  const sheets = useReadable();
  const workspace = useWorkspace();
  return useMemo(() => rowsOf(sheets, workspace), [sheets, workspace]);
}

/** Whether the person may change all the time they see: tags are on everybody's entries. */
export function useMayChangeAll(): boolean {
  const { rights, writable } = useSpace();
  return writable && (rights.controls || !rights.manages);
}

/**
 * How the person may change someone's time: their own, or anybody's for an
 * admin. Undefined for time they may only look at.
 */
export function useLogOf(): (
  owner: Person,
  sheetId?: string,
) => TimeLog | undefined {
  const { me, rights, writable } = useSpace();
  return (owner, sheetId) =>
    writable && (rights.controls || owner.address === me?.address)
      ? timeLog(owner, sheetId)
      : undefined;
}
