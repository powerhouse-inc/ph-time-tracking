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

async function place(
  directory: Directory,
  driveId: string,
): Promise<DriveHome> {
  const entry = await directory?.locate(driveId).catch(() => undefined);
  return entry ? { kind: "server", base: entry.base } : { kind: "here" };
}
