import { useState, type SubmitEvent } from "react";
import { ArchiveToggle } from "../components/archive-toggle.js";
import { EmptyState, InlineText, PageHeader } from "../components/ui.js";
import { workspaceApi } from "../lib/api.js";
import { plural } from "../lib/format.js";
import { useWorkspace } from "../lib/hooks.js";

export default function ClientsPage() {
  const { data: workspace } = useWorkspace();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  if (!workspace) return null;
  const { id, clients, projects } = workspace;
  const archived = clients.filter((c) => c.status === "ARCHIVED").length;

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    void workspaceApi
      .addClient(id, name.trim())
      .then(() => setName(""))
      .finally(() => setBusy(false));
  };

  return (
    <>
      <PageHeader title="Clients" subtitle="Who the work is for." />
      <form onSubmit={add} className="mb-4 flex items-center gap-2">
        <input
          className="ops-input min-w-0 flex-1"
          aria-label="Name of a new client"
          placeholder="Name of a new client"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="submit"
          className="ops-btn-primary"
          disabled={busy || !name.trim()}
        >
          Add client
        </button>
      </form>

      {clients.length === 0 ? (
        <EmptyState>No clients yet.</EmptyState>
      ) : (
        <div className="ops-card overflow-hidden">
          {clients
            .filter((c) => showArchived || c.status === "ACTIVE")
            .map((c) => (
              <div
                key={c.localId}
                className="flex items-center gap-3 border-b border-ops-ink-600/50 px-4 py-2 last:border-0!"
              >
                <InlineText
                  className="min-w-0 flex-1"
                  label={`Name of ${c.name}`}
                  value={c.name}
                  required
                  onSave={(v) =>
                    workspaceApi.updateClient(id, c.localId, { name: v })
                  }
                />
                <span className="text-xs whitespace-nowrap text-ops-mist-300">
                  {plural(
                    projects.filter((p) => p.clientId === c.localId).length,
                    "project",
                  )}
                </span>
                <ArchiveToggle
                  name={c.name}
                  status={c.status}
                  onChange={(status) =>
                    workspaceApi.updateClient(id, c.localId, { status })
                  }
                />
              </div>
            ))}
        </div>
      )}
      {archived > 0 && (
        <button
          type="button"
          className="ops-link mt-3 text-sm"
          onClick={() => setShowArchived((s) => !s)}
        >
          {showArchived ? "Hide" : "Show"} {archived} archived
        </button>
      )}
    </>
  );
}
