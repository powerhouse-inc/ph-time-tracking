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
      ready: Promise<void>;
    }
  | { kind: "connect"; driveId: string };

interface DriveData {
  backend: Backend;
  mayChange: boolean | undefined;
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
    const live = createLiveDrive(driveId, serverDriveSource(base, driveId));
    backend = { kind: "server", base, driveId, live, ready: live.refresh() };
    lives.set(key, backend);
  }
  return backend;
}

/** The live copies that were on the screen before: they missed what changed while they weren't. */
const opened = new WeakSet<LiveDrive>();

/** Keeps a server drive's copy current: the change feed while visible, paused when hidden, and a slow safety net. */
function useKeptCurrent(backend: Backend) {
  useEffect(() => {
    if (backend.kind !== "server") return;
    const { base, driveId, live } = backend;
    const left = opened.has(live);
    opened.add(live);
    return keepCurrent({
      left,
      listen: ({ onEvent, onDown }) =>
        startLiveFeed(base, driveId, live, {
          onEvent,
          onDown: (error) => {
            onDown(error);
            console.warn(
              "Time Tracking: live updates paused; checking the server every minute.",
              error,
            );
          },
        }),
      refresh: () => void live.refresh(),
      visible: () => document.visibilityState === "visible",
      onVisibility: (listener) => {
        document.addEventListener("visibilitychange", listener);
        return () => document.removeEventListener("visibilitychange", listener);
      },
    });
  }, [backend]);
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
  return <DriveContext value={value}>{children}</DriveContext>;
}

function connectionFor(backend: Backend, writable: boolean): Connection {
  const guard = () => {
    if (!writable) throw new Error(VIEW_ONLY);
  };
  if (backend.kind === "server") {
    const { base, driveId, live, ready } = backend;
    return {
      documents: async () => {
        await ready;
        await live.syncTree();
        return live.getSnapshot().documents ?? [];
      },
      held: () => live.getSnapshot().documents ?? [],
      write: async (id, actions) => {
        guard();
        await live.write(id, actions);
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

function useConnectDocuments(enabled: boolean) {
  const nodes = useNodesInSelectedDrive();
  const cache = useDocumentCache();
  const listed = useMemo(
    () =>
      enabled
        ? nodes?.filter((node) => node.kind === "file").map((node) => node.id)
        : undefined,
    [nodes, enabled],
  );
  const ids = useDeferredValue(listed);
  const loadable = ids?.length && cache ? use(check(cache, ids)) : undefined;
  const documents = useDocuments(loadable);
  useEffect(() => {
    if (enabled) connectDocuments.current = documents ?? [];
  }, [enabled, documents]);
  return documents;
}

const noSubscribe = () => () => undefined;
const nothing = () => undefined;
const NONE: readonly PHDocument[] = [];

/** The open drive's documents. Suspends while they first load, and stays live. */
export function useDriveDocuments(): readonly PHDocument[] {
  const { backend } = useDrive();
  const server = backend.kind === "server" ? backend : undefined;
  const snapshot = useSyncExternalStore(
    server ? server.live.subscribe : noSubscribe,
    server ? server.live.getSnapshot : nothing,
  );
  const held = useConnectDocuments(!server);
  if (!server) return held ?? NONE;
  if (!snapshot || snapshot.status === "loading") use(server.ready);
  return snapshot?.documents ?? NONE;
}

/** Whether the drive's documents could be read, and how to try again. */
export function useDriveReading() {
  const { backend } = useDrive();
  const server = backend.kind === "server" ? backend : undefined;
  const snapshot = useSyncExternalStore(
    server ? server.live.subscribe : noSubscribe,
    server ? server.live.getSnapshot : nothing,
  );
  return {
    failed: !!snapshot?.error,
    /** Whether the drive's tree names a document of this type, readable or not. */
    lists: (documentType: string) =>
      !!snapshot?.nodes?.some((node) => node.documentType === documentType),
    readAgain: () => server?.live.refresh() ?? Promise.resolve(),
  };
}

/** The drive on its server, with the picture Connect shows for it; undefined until it is read. */
export function useServerDrive() {
  const { backend } = useDrive();
  const server = backend.kind === "server" ? backend : undefined;
  const drive = useSyncExternalStore(
    server ? server.live.subscribe : noSubscribe,
    server ? server.live.getSnapshot : nothing,
  )?.drive;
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
