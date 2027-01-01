import { isMoving } from "../from-server.js";
import type { useSwitchboards } from "@powerhousedao/reactor-browser";

/** Where a drive is kept, as the host's directory places it. */
export type DriveHome =
  /** On a server: `base` is its address. */
  | { kind: "server"; base: string }
  /** Only in this browser, or the directory could not say. */
  | { kind: "here" };

type Directory = ReturnType<typeof useSwitchboards>;

const homes = new WeakMap<object, Map<string, Promise<DriveHome>>>();
const NO_DIRECTORY = {};

/** Asks where a drive is kept, once per directory and drive, so `use` meets the same promise on every render. */
export function homeOf(
  directory: Directory,
  driveId: string,
): Promise<DriveHome> {
  const key = directory ?? NO_DIRECTORY;
  let byDrive = homes.get(key);
  if (!byDrive) homes.set(key, (byDrive = new Map()));
  const known = byDrive.get(driveId);
  if (known) return known;
  const asked = place(directory, driveId);
  byDrive.set(driveId, asked);
  return asked;
}

/** Has the directory asked again the next time: a drive without a server may get one. */
export const forgetHome = (directory: Directory, driveId: string) =>
  homes.get(directory ?? NO_DIRECTORY)?.delete(driveId);

const KEPT = "ph-time-tracking:drive-server:";
/** The server a drive was found on before, kept in this browser. */
function lastServer(driveId: string): string | undefined {
  try {
    return localStorage.getItem(KEPT + driveId) ?? undefined;
  } catch {
    return undefined;
  }
}
function keepServer(driveId: string, base: string): void {
  try {
    localStorage.setItem(KEPT + driveId, base);
  } catch {
    // Without it, the next visit asks the directory alone.
  }
}

const ASK_AGAIN_MS = 100;
const MOST_ASKED = 100;

/**
 * The directory knows a drive by its sync, which is missing when the server
 * refused or could not be reached as the page loaded. Such a drive is not kept
 * here: taken for an empty one, it would offer to be set up a second time.
 */
async function place(
  directory: Directory,
  driveId: string,
): Promise<DriveHome> {
  for (let asked = 1; ; asked++) {
    const wasMoving = isMoving(driveId);
    const entry = await directory?.locate(driveId).catch(() => undefined);
    if (entry) {
      keepServer(driveId, entry.base);
      return { kind: "server", base: entry.base };
    }
    const base = lastServer(driveId);
    if (base) return { kind: "server", base };
    if (asked >= MOST_ASKED || !(wasMoving || isMoving(driveId)))
      return { kind: "here" };
    await new Promise((resolve) => setTimeout(resolve, ASK_AGAIN_MS));
  }
}
