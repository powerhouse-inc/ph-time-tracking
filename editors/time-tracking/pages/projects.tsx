import { Archive, MoreVertical, Pencil, Plus, RotateCcw } from "lucide-react";
import type { Project } from "document-models/timetracking-workspace";
import { useMemo, useState } from "react";
import { MenuItem, Popover } from "../components/popover.js";
import { Progress } from "../components/progress.js";
import { ProjectDialog } from "../components/project-dialog.js";
import {
  ArchivedSwitch,
  Dot,
  EmptyState,
  hasWords,
  PageHeader,
  SearchField,
} from "../components/ui.js";
import { workspaceApi } from "../lib/api.js";
import { formatAmount, groupsOf } from "../lib/report.js";
import { useRights, useRows, useWorkspace } from "../lib/space.js";

export default function ProjectsPage() {
  const { id, projects, clients, currency } = useWorkspace();
  const { manages } = useRights();
  const rows = useRows();
  const [editing, setEditing] = useState<Project | "new">();
  const [showArchived, setShowArchived] = useState(false);
  const [words, setWords] = useState("");
  const spent = useMemo(
    () => new Map(groupsOf(rows, "project").map((g) => [g.key, g.seconds])),
    [rows],
  );
  const clientName = (clientId: string | null | undefined) =>
    clients.find((c) => c.id === clientId)?.name;
  const archived = projects.filter((p) => p.status === "ARCHIVED").length;

  return (
    <>
      <PageHeader title="Projects">
        {projects.length > 5 && (
          <SearchField label="Find a project" value={words} onType={setWords} />
        )}
        {manages && (
          <button
            type="button"
            className="tt-btn-primary"
            onClick={() => setEditing("new")}
          >
            <Plus size={16} /> New project
          </button>
        )}
      </PageHeader>
      {projects.length === 0 ? (
        <EmptyState title="No projects yet">
          <p>
            {manages
              ? "A project shows in one colour where the time went."
              : "The people who run the space can add them."}
          </p>
        </EmptyState>
      ) : (
        <div className="tt-card overflow-x-auto">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Project</th>
                <th className="tt-wide">Client</th>
                {manages && (
                  <th data-number className="tt-wide">
                    Rate
                  </th>
                )}
                <th className="md:w-60!">{manages ? "Time" : "Your time"}</th>
                {manages && <th className="w-12" />}
              </tr>
            </thead>
            <tbody>
              {projects
                .filter(
                  (p) =>
                    (showArchived || p.status === "ACTIVE") &&
                    hasWords(words, p.name, clientName(p.clientId)),
                )
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((project) => {
                  const seconds = spent.get(project.id) ?? 0;
                  return (
                    <tr
                      key={project.id}
                      className={
                        project.status === "ARCHIVED" ? "opacity-60" : ""
                      }
                    >
                      <td>
                        <span className="flex items-center gap-2.5 font-medium">
                          <Dot color={project.color} />
                          {project.name}
                        </span>
                        {project.clientId && (
                          <span className="ml-5 block text-xs text-tt-muted md:hidden!">
                            {clientName(project.clientId)}
                          </span>
                        )}
                      </td>
                      <td className="tt-wide text-tt-muted">
                        {clientName(project.clientId)}
                      </td>
                      {manages && (
                        <td data-number className="tt-wide text-tt-muted">
                          {!project.billable
                            ? "Not billable"
                            : project.hourlyRate
                              ? formatAmount(project.hourlyRate, currency)
                              : "–"}
                        </td>
                      )}
                      <td>
                        <Progress
                          seconds={seconds}
                          planned={
                            manages ? (project.estimatedHours ?? 0) * 3600 : 0
                          }
                          limit
                        />
                      </td>
                      {manages && (
                        <td className="py-1!">
                          <ProjectMenu
                            project={project}
                            onEdit={() => setEditing(project)}
                            onArchive={(status) =>
                              void workspaceApi.updateProject(id, project.id, {
                                status,
                              })
                            }
                          />
                        </td>
                      )}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
      <ArchivedSwitch
        count={archived}
        shown={showArchived}
        onSwitch={() => setShowArchived((shown) => !shown)}
      />
      {editing && (
        <ProjectDialog
          project={editing === "new" ? undefined : editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}

function ProjectMenu({
  project,
  onEdit,
  onArchive,
}: {
  project: Project;
  onEdit: () => void;
  onArchive: (status: Project["status"]) => void;
}) {
  const isArchived = project.status === "ARCHIVED";
  return (
    <Popover
      label={`More for ${project.name}`}
      className="tt-icon-btn"
      trigger={<MoreVertical size={16} />}
    >
      {(close) => (
        <div className="flex w-40 flex-col">
          <MenuItem
            onPick={() => {
              close();
              onEdit();
            }}
          >
            <Pencil size={16} /> Edit
          </MenuItem>
          <MenuItem
            onPick={() => {
              close();
              onArchive(isArchived ? "ACTIVE" : "ARCHIVED");
            }}
          >
            {isArchived ? <RotateCcw size={16} /> : <Archive size={16} />}
            {isArchived ? "Restore" : "Archive"}
          </MenuItem>
        </div>
      )}
    </Popover>
  );
}
