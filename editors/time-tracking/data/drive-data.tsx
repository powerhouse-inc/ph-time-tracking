import {
  addDocument,
  dispatchActions,
  useDocumentCache,
  useDocuments,
  useNodesInSelectedDrive,
  useSwitchboards,
  useUser,
} from "@powerhousedao/reactor-browser";
import type { DocumentDriveDocument } from "@powerhousedao/shared/document-drive";
import type { Action, PHDocument } from "document-model";
import {
  createContext,
  use,
  useContext,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { askMayChange } from "./access-api.js";
import { VIEW_ONLY } from "./access.js";
import { connect, type Connection } from "./connection.js";
import { forgetHome, homeOf } from "./drive-home.js";
import { keepCurrent } from "./keep-current.js";
import { createLiveDrive, type LiveDrive } from "./live-drive.js";
import { createLoadableChecks } from "./loadable.js";
import { createOnServer, serverDriveSource, startLiveFeed } from "./server.js";
import { createUnsent, type Unsent } from "./unsent.js";
import { toast } from "../lib/toast.js";

/**
 * Where the open drive's documents come from.
 *
 * A drive kept on a Switchboard is read from and written to that server: a
 * member's first visit sees what the drive holds, and their changes are checked
 * against the drive like the owner's. Connect's own copy can start empty, and
 * what is created through it leaves as batches the server refuses from anyone
 * who isn't its admin. A drive kept only in this browser stays on Connect.
 */
type Backend =
  | {
      kind: "server";
      base: string;
      driveId: string;
      live: LiveDrive;
      unsent: Unsent;
      ready: Promise<void>;
    }
  | { kind: "connect"; driveId: string };

interface DriveData {
  backend: Backend;
  mayChange: boolean | undefined;
  /** Of a drive that is only in this browser. */
  documents?: readonly PHDocument[];
}

const DriveContext = createContext<DriveData | undefined>(undefined);

function useDrive(): DriveData {
  const drive = useContext(DriveContext);
  if (!drive) throw new Error("Time Tracking: no drive is open.");
  return drive;
}

type ServerBackend = Extract<Backend, { kind: "server" }>;
const lives = new Map<string, ServerBackend>();
/** One live copy per server, drive and person for the page, read once when first asked for. */
function serverBackend(base: string, driveId: string, me: string) {
  const key = `${base}\n${driveId}\n${me}`;
  let backend = lives.get(key);
  if (!backend) {
    const source = serverDriveSource(base, driveId);
    const live: LiveDrive = createLiveDrive(driveId, source, (document) =>
      unsent.shown(document),
    );
    const unsent: Unsent = createUnsent(
      `ph-time-tracking unsent\n${key}`,
      live,
      source,
      (message) => toast(message, { kind: "error" }),
    );
    const ready = live.refresh();
    backend = { kind: "server", base, driveId, live, unsent, ready };
    lives.set(key, backend);
  }
  return backend;
}

/** The live copies that were on the screen before: they missed what changed while they weren't. */
const opened = new WeakSet<LiveDrive>();

/** How often what is kept is tried again, while somebody looks. */
const TRY_AGAIN_MS = 10_000;

/** Keeps a server drive's copy current: the change feed while visible, paused when hidden, and a slow safety net. */
function useKeptCurrent(backend: Backend) {
  useEffect(() => {
    if (backend.kind !== "server") return;
    const { base, driveId, live, unsent } = backend;
    const left = opened.has(live);
    opened.add(live);
    const refresh = () => {
      void live.refresh();
      void unsent.flush();
    };
    if (!document.hidden) void unsent.flush();
    return keepCurrent({
      left,
      listen: ({ onEvent, onDown }) => {
        // It says when it is up, and never that it isn’t.
        onDown(undefined);
        return startLiveFeed(base, driveId, live, () => {
          onEvent();
          refresh();
        });
      },
      refresh,
      visible: () => document.visibilityState === "visible",
      onVisibility: (listener) => {
        document.addEventListener("visibilitychange", listener);
        return () => document.removeEventListener("visibilitychange", listener);
      },
      onOnline: (listener) => {
        window.addEventListener("online", listener);
        return () => window.removeEventListener("online", listener);
      },
    });
  }, [backend]);
  const unsent = backend.kind === "server" ? backend.unsent : undefined;
  const { unsaved } = useSnapshot(backend) ?? {};
  useEffect(() => {
    if (!unsaved) return;
    const timer = setInterval(() => {
      if (!document.hidden) void unsent?.flush();
    }, TRY_AGAIN_MS);
    return () => clearInterval(timer);
  }, [unsaved, unsent]);
}

/** Whether the person may change a server drive; undefined while the answer is unknown. */
function useMayChange(backend: Backend, me: string) {
  const [answer, setAnswer] = useState<{ key: string; may?: boolean }>();
  const key =
    backend.kind === "server"
      ? `${backend.base}\n${backend.driveId}\n${me}`
      : "";
  useEffect(() => {
    if (backend.kind !== "server") return;
    let current = true;
    void askMayChange(backend.base, backend.driveId).then((may) => {
      if (current) setAnswer({ key, may });
    });
    return () => {
      current = false;
    };
  }, [backend, key]);
  if (backend.kind === "connect") return true;
  return answer?.key === key ? answer.may : undefined;
}

/** Decides where the drive's documents come from, keeps them current, and opens the way to write them. */
export function DriveDataProvider({
  driveId,
  children,
}: {
  driveId: string;
  children: ReactNode;
}) {
  const directory = useSwitchboards();
  const me = useUser()?.address.toLowerCase() ?? "";
  const home = use(homeOf(directory, driveId));
  useEffect(() => {
    if (home.kind !== "server")
      return () => void forgetHome(directory, driveId);
  }, [home, directory, driveId]);
  const backend = useMemo<Backend>(
    () =>
      home.kind === "server"
        ? serverBackend(home.base, driveId, me)
        : { kind: "connect", driveId },
    [home, driveId, me],
  );
  useKeptCurrent(backend);
  const mayChange = useMayChange(backend, me);
  const writable = mayChange !== false;
  const value = useMemo(() => ({ backend, mayChange }), [backend, mayChange]);
  useLayoutEffect(
    () => connect(connectionFor(backend, writable)),
    [backend, writable],
  );
  return backend.kind === "server" ? (
    <DriveContext value={value}>{children}</DriveContext>
  ) : (
    <ConnectDocuments drive={value}>{children}</ConnectDocuments>
  );
}

function connectionFor(backend: Backend, writable: boolean): Connection {
  const guard = () => {
    if (!writable) throw new Error(VIEW_ONLY);
  };
  if (backend.kind === "server") {
    const { base, driveId, live, unsent, ready } = backend;
    return {
      documents: async () => {
        await ready;
        await live.readNewer();
        return live.getSnapshot().documents ?? [];
      },
      held: () => live.getSnapshot().documents ?? [],
      write: async (id, actions) => {
        guard();
        await unsent.during(id, actions, () => live.write(id, actions));
      },
      keep: async (id, actions) => {
        guard();
        await unsent.keep(id, actions);
      },
      create: async (name, type) => {
        guard();
        const id = await createOnServer(base, driveId, name, type);
        await live.syncTree();
        return id;
      },
    };
  }
  return {
    documents: () => Promise.resolve(connectDocuments.current),
    held: () => connectDocuments.current,
    write: (id, actions) =>
      new Promise<void>((resolve, reject) => {
        dispatchActions(
          [...actions] as Action[],
          id,
          (errors) => reject(errors[0] ?? new Error("The change was refused.")),
          (_result, { rejected }) => {
            if (rejected.length === 0) resolve();
          },
        ).catch(reject);
      }),
    create: async (name, type) =>
      (await addDocument(backend.driveId, name, type)).id,
  };
}

/** What Connect held of a browser-only drive when a view last read it. */
const connectDocuments: { current: readonly PHDocument[] } = { current: [] };
const check = createLoadableChecks();

/** Only a drive in this browser is read through Connect: its hooks ask, too. */
function ConnectDocuments({
  drive,
  children,
}: {
  drive: DriveData;
  children: ReactNode;
}) {
  const nodes = useNodesInSelectedDrive();
  const cache = useDocumentCache();
  const listed = useMemo(
    () => nodes?.filter((node) => node.kind === "file").map((node) => node.id),
    [nodes],
  );
  const ids = useDeferredValue(listed);
  const loadable = ids?.length && cache ? use(check(cache, ids)) : undefined;
  const documents = useDocuments(loadable);
  useEffect(() => {
    connectDocuments.current = documents ?? [];
  }, [documents]);
  const value = useMemo(() => ({ ...drive, documents }), [drive, documents]);
  return <DriveContext value={value}>{children}</DriveContext>;
}

const noSubscribe = () => () => undefined;
const nothing = () => undefined;
const NONE: readonly PHDocument[] = [];

/** What is known of a server drive; undefined for one that is only in this browser. */
function useSnapshot(backend: Backend) {
  const live = backend.kind === "server" ? backend.live : undefined;
  return useSyncExternalStore(
    live ? live.subscribe : noSubscribe,
    live ? live.getSnapshot : nothing,
  );
}

/** The open drive’s documents. Suspends while they first load, and stays live. */
export function useDriveDocuments(): readonly PHDocument[] {
  const { backend, documents } = useDrive();
  const snapshot = useSnapshot(backend);
  if (backend.kind === "connect") return documents ?? NONE;
  // Each time, not only while it loads: when the records came between React's
  // two tries, the second one did without it, and React threw (error 520).
  use(backend.ready);
  return snapshot?.documents ?? NONE;
}

/** Whether the drive’s documents could be read, and how to try again. */
export function useDriveReading() {
  const { backend } = useDrive();
  const server = backend.kind === "server" ? backend : undefined;
  const snapshot = useSnapshot(backend);
  return {
    failed: !!snapshot?.error,
    /** Whether changes of the person wait for the server to answer. */
    unsaved: !!snapshot?.unsaved,
    /** Whether the drive's tree names a document of this type, readable or not. */
    lists: (documentType: string) =>
      !!snapshot?.nodes?.some((node) => node.documentType === documentType),
    readAgain: () => server?.live.refresh() ?? Promise.resolve(),
  };
}

/** The drive on its server, with the picture Connect shows for it; undefined until it is read. */
export function useServerDrive() {
  const { backend } = useDrive();
  const drive = useSnapshot(backend)?.drive;
  if (!drive) return undefined;
  const { icon } = (drive as DocumentDriveDocument).state.global;
  return { id: drive.header.id, icon };
}

/** Whether the person may change the drive; true until its server says otherwise. */
export function useDriveWritable(): boolean {
  return useDrive().mayChange !== false;
}

/** Automatic writes wait for permission on a server drive. */
export function useWriteConfirmed(): boolean {
  return useDrive().mayChange === true;
}

/** The server that keeps the drive; undefined for one that is only in this browser. */
export function useDriveServer():
  | { base: string; driveId: string }
  | undefined {
  const { backend } = useDrive();
  return backend.kind === "server" ? backend : undefined;
}
