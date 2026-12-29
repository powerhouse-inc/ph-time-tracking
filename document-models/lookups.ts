import { isDraft, original } from "mutative";

/** Read before writing. The base sees earlier operations, but not this one's edits. */
export function readBase<T>(items: T[]): readonly T[] {
  return isDraft(items) ? original(items) : items;
}

/** Scan plain rows and draft only the match. */
export function findById<T extends { id: string }>(items: T[], id: string) {
  const index = readBase(items).findIndex((item) => item.id === id);
  return index === -1 ? undefined : items[index];
}
