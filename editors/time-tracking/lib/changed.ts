/**
 * What is different in `after`: only that is sent, or a dialog would undo what
 * somebody else changed while it was open.
 */
export function changed<T extends object>(
  before: { [K in keyof T]?: unknown },
  after: T,
): Partial<T> {
  const patch: Partial<T> = {};
  for (const key of Object.keys(after) as (keyof T)[])
    if (
      JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null)
    )
      patch[key] = after[key];
  return patch;
}

export const isEmpty = (patch: object) => Object.keys(patch).length === 0;
