/** One entry of a drive's tree. */
export interface NodeLike {
  id: string;
  name: string;
  kind: string;
  parentFolder?: string | null;
  documentType?: string;
}

/** Reads one entry of a drive's tree, or undefined when it is not one. */
export function asNode(raw: unknown): NodeLike | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const n = raw as Record<string, unknown>;
  if (
    typeof n.id !== "string" ||
    typeof n.name !== "string" ||
    typeof n.kind !== "string"
  )
    return undefined;
  return {
    id: n.id,
    name: n.name,
    kind: n.kind,
    parentFolder: typeof n.parentFolder === "string" ? n.parentFolder : null,
    ...(typeof n.documentType === "string"
      ? { documentType: n.documentType }
      : {}),
  };
}
