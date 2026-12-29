/** One entry of a drive's tree, as far as the app reads it. */
export interface NodeLike {
  id: string;
  kind: string;
  documentType?: string;
}

/** Reads one entry of a drive's tree, or undefined when it is not one. */
export function asNode(raw: unknown): NodeLike | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { id, kind, documentType } = raw as Record<string, unknown>;
  if (typeof id !== "string" || typeof kind !== "string") return undefined;
  return {
    id,
    kind,
    ...(typeof documentType === "string" && { documentType }),
  };
}
