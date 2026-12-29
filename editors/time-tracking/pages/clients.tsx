import { Archive, RotateCcw } from "lucide-react";
import { useMemo, useState, type SubmitEvent } from "react";
import {
  ArchivedSwitch,
  EmptyState,
  InlineText,
  PageHeader,
} from "../components/ui.js";
import { workspaceApi } from "../lib/api.js";
import { groupsOf } from "../lib/report.js";
import { useRows, useWorkspace } from "../lib/space.js";
import { formatDuration } from "../lib/time.js";
import { useBusy } from "../lib/use-busy.js";

export default function ClientsPage() {
  const { id, clients, projects } = useWorkspace();
  const rows = useRows();
  const [name, setName] = useState("");
  const [busy, run] = useBusy();
  const [showArchived, setShowArchived] = useState(false);
  const spent = useMemo(
    () => new Map(groupsOf(rows, "client").map((g) => [g.key, g.seconds])),
    [rows],
  );

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name.trim() || busy) return;
    run(() => workspaceApi.addClient(id, name.trim()).then(() => setName("")));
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
                <th data-number>Projects</th>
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
                  return (
                    <tr
                      key={client.id}
                      className={isArchived ? "opacity-60" : ""}
                    >
                      <td className="min-w-40 px-2! py-1!">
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
                      </td>
                      <td data-number className="text-tt-muted">
                        {
                          projects.filter((p) => p.clientId === client.id)
                            .length
                        }
                      </td>
                      <td data-number>
                        {formatDuration(spent.get(client.id) ?? 0)}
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
