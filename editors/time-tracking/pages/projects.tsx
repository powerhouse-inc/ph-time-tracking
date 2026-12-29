import { Archive, MoreVertical, Pencil, Plus, RotateCcw } from "lucide-react";
import type { Project } from "document-models/timetracking-workspace";
import { useMemo, useState } from "react";
import { percent } from "../components/charts.js";
import { MenuItem, Popover } from "../components/popover.js";
import { ProjectDialog } from "../components/project-dialog.js";
import {
  ArchivedSwitch,
  Dot,
  EmptyState,
  PageHeader,
} from "../components/ui.js";
import { workspaceApi } from "../lib/api.js";
import { formatAmount, groupsOf } from "../lib/report.js";
import { useCanManage, useRows, useWorkspace } from "../lib/space.js";
import { formatDuration } from "../lib/time.js";

export default function ProjectsPage() {
  const { id, projects, clients, currency } = useWorkspace();
  const canManage = useCanManage();
  const rows = useRows();
  const [editing, setEditing] = useState<Project | "new">();
  const [showArchived, setShowArchived] = useState(false);
  const spent = useMemo(
    () => new Map(groupsOf(rows, "project").map((g) => [g.key, g.seconds])),
    [rows],
  );
  const archived = projects.filter((p) => p.status === "ARCHIVED").length;

  return (
    <>
      <PageHeader title="Projects">
        {canManage && (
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
            {canManage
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
                <th>Client</th>
                {canManage && <th data-number>Rate</th>}
                <th data-number>{canManage ? "Time" : "Your time"}</th>
                {canManage && <th className="w-48">Estimate</th>}
                {canManage && <th className="w-12" />}
              </tr>
            </thead>
            <tbody>
              {projects
                .filter((p) => showArchived || p.status === "ACTIVE")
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
                        <span className="flex min-w-32 items-center gap-2.5 font-medium">
                          <Dot color={project.color} />
                          {project.name}
                        </span>
                      </td>
                      <td className="text-tt-muted">
                        {clients.find((c) => c.id === project.clientId)?.name}
                      </td>
                      {canManage && (
                        <td data-number className="text-tt-muted">
                          {!project.billable
                            ? "Not billable"
                            : project.hourlyRate
                              ? formatAmount(project.hourlyRate, currency)
                              : "–"}
                        </td>
                      )}
                      <td data-number>{formatDuration(seconds)}</td>
                      {canManage && (
                        <td>
                          <Estimate
                            hours={project.estimatedHours}
                            seconds={seconds}
                          />
                        </td>
                      )}
                      {canManage && (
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

/** How much of the planned hours is used. */
function Estimate({
  hours,
  seconds,
}: {
  hours: number | null | undefined;
  seconds: number;
}) {
  if (!hours) return <span className="text-tt-muted">–</span>;
  const planned = hours * 3600;
  const over = seconds > planned;
  return (
    <span className="flex min-w-32 flex-col gap-1 text-xs text-tt-muted">
      <span className={over ? "font-semibold text-tt-bad" : ""}>
        {percent(seconds, planned)} of {hours} h
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-tt-line">
        <span
          className={`block h-full rounded-full ${over ? "bg-tt-bad" : "bg-tt-pink"}`}
          style={{ width: `${Math.min(100, (seconds / planned) * 100)}%` }}
        />
      </span>
    </span>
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
