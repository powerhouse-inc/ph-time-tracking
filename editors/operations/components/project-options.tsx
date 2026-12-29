import type { WorkspaceProject } from "../lib/types.js";

/**
 * The projects a person can pick: the active ones, and the one already chosen,
 * which may have been archived since.
 */
export function ProjectOptions({
  projects,
  current,
}: {
  projects: WorkspaceProject[];
  current: string | null | undefined;
}) {
  return (
    <>
      <option value="">No project</option>
      {projects
        .filter((p) => p.status === "ACTIVE" || p.localId === current)
        .map((p) => (
          <option key={p.localId} value={p.localId}>
            {p.status === "ACTIVE" ? p.name : `${p.name} (archived)`}
          </option>
        ))}
    </>
  );
}
