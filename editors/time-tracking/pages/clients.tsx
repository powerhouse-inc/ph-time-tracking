import { Archive, ChevronRight, RotateCcw } from "lucide-react";
import { Fragment, useMemo, useState, type SubmitEvent } from "react";
import {
  ArchivedSwitch,
  Dot,
  EmptyState,
  InlineText,
  PageHeader,
  ProjectName,
} from "../components/ui.js";
import { workspaceApi } from "../lib/api.js";
import { groupsOf } from "../lib/report.js";
import { useRows, useWorkspace } from "../lib/space.js";
import { formatDuration } from "../lib/time.js";
import { useBusy } from "../lib/use-busy.js";
import { emptied } from "../lib/use-draft.js";

export default function ClientsPage() {
  const { id, clients, projects } = useWorkspace();
  const rows = useRows();
  const [name, setName] = useState("");
  const [busy, run] = useBusy();
  const [showArchived, setShowArchived] = useState(false);
  /** The clients whose projects are in sight. */
  const [open, setOpen] = useState<readonly string[]>([]);
  const spent = useMemo(
    () => ({
      client: groupsOf(rows, "client"),
      project: groupsOf(rows, "project"),
    }),
    [rows],
  );
  const spentOn = (what: "client" | "project", key: string) =>
    spent[what].find((group) => group.key === key)?.seconds ?? 0;

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name.trim() || busy) return;
    run(() =>
      workspaceApi
        .addClient(id, name.trim())
        .then(() => setName(emptied(name, ""))),
    );
  };

  return (
    <>
      <PageHeader title="Clients">
        <form onSubmit={add} className="flex items-center gap-2">
          <input
            className="tt-input w-52"
            aria-label="Name of a new client"
            placeholder="Name of a new client"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button
            type="submit"
            className="tt-btn-primary"
            disabled={busy || !name.trim()}
          >
            Add
          </button>
        </form>
      </PageHeader>
      {clients.length === 0 ? (
        <EmptyState title="No clients yet">
          <p>
            A project can have a client, so reports add up the time for them.
          </p>
        </EmptyState>
      ) : (
        <div className="tt-card overflow-x-auto">
          <table className="tt-table">
            <thead>
              <tr>
                <th>Client</th>
                <th data-number className="tt-wide">
                  Projects
                </th>
                <th data-number>Time</th>
                <th className="w-12" />
              </tr>
            </thead>
            <tbody>
              {clients
                .filter((c) => showArchived || c.status === "ACTIVE")
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((client) => {
                  const isArchived = client.status === "ARCHIVED";
                  const label = `${isArchived ? "Restore" : "Archive"} ${client.name}`;
                  const own = projects.filter((p) => p.clientId === client.id);
                  const isOpen = open.includes(client.id) && own.length > 0;
                  return (
                    <Fragment key={client.id}>
                      <tr className={isArchived ? "opacity-60" : ""}>
                        <td className="px-2! py-1!">
                          <span className="flex items-center gap-1">
                            <button
                              type="button"
                              className="tt-icon-btn"
                              aria-expanded={isOpen}
                              aria-label={`Projects of ${client.name}`}
                              disabled={own.length === 0}
                              onClick={() =>
                                setOpen((ids) =>
                                  isOpen
                                    ? ids.filter((one) => one !== client.id)
                                    : [...ids, client.id],
                                )
                              }
                            >
                              <ChevronRight
                                size={16}
                                className={isOpen ? "rotate-90" : ""}
                              />
                            </button>
                            <InlineText
                              className="font-medium"
                              label={`Name of ${client.name}`}
                              value={client.name}
                              required
                              onSave={(value) =>
                                workspaceApi.updateClient(id, client.id, {
                                  name: value,
                                })
                              }
                            />
                          </span>
                        </td>
                        <td data-number className="tt-wide text-tt-muted">
                          {own.length}
                        </td>
                        <td data-number>
                          {formatDuration(spentOn("client", client.id))}
                        </td>
                        <td className="py-1!">
                          <button
                            type="button"
                            className="tt-icon-btn"
                            aria-label={label}
                            title={label}
                            onClick={() =>
                              void workspaceApi.updateClient(id, client.id, {
                                status: isArchived ? "ACTIVE" : "ARCHIVED",
                              })
                            }
                          >
                            {isArchived ? (
                              <RotateCcw size={16} />
                            ) : (
                              <Archive size={16} />
                            )}
                          </button>
                        </td>
                      </tr>
                      {isOpen &&
                        own.map((project) => (
                          <tr key={project.id} className="bg-tt-page">
                            <td className="pl-12!">
                              <span className="flex items-center gap-2">
                                <Dot color={project.color} />
                                <ProjectName {...project} />
                                {project.status === "ARCHIVED" && (
                                  <span className="text-xs text-tt-muted">
                                    Archived
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="tt-wide" />
                            <td data-number>
                              {formatDuration(spentOn("project", project.id))}
                            </td>
                            <td />
                          </tr>
                        ))}
                    </Fragment>
                  );
                })}
            </tbody>
          </table>
        </div>
      )}
      <ArchivedSwitch
        count={clients.filter((c) => c.status === "ARCHIVED").length}
        shown={showArchived}
        onSwitch={() => setShowArchived((shown) => !shown)}
      />
    </>
  );
}
