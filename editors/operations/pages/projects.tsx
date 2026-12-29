import { useState, type SubmitEvent } from "react";
import { ArchiveToggle } from "../components/archive-toggle.js";
import { Dot, EmptyState, InlineText, PageHeader } from "../components/ui.js";
import { workspaceApi } from "../lib/api.js";
import { useWorkspace } from "../lib/hooks.js";

const COLORS: [string, string][] = [
  ["Pink", "#e57cd8"],
  ["Purple", "#a855f7"],
  ["Indigo", "#6366f1"],
  ["Blue", "#3b82f6"],
  ["Green", "#22c55e"],
  ["Yellow", "#eab308"],
  ["Orange", "#f97316"],
  ["Red", "#ef4444"],
];
const COLUMNS =
  "grid min-w-[44rem] grid-cols-[minmax(12rem,1fr)_10rem_6rem_8rem_5rem] items-center gap-3 px-4";

export default function ProjectsPage() {
  const { data: workspace } = useWorkspace();
  const [name, setName] = useState("");
  const [clientId, setClientId] = useState("");
  const [color, setColor] = useState(COLORS[0]![1]);
  const [busy, setBusy] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  if (!workspace) return null;
  const { id, projects, clients } = workspace;
  const archived = projects.filter((p) => p.status === "ARCHIVED").length;

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    void workspaceApi
      .addProject(id, {
        name: name.trim(),
        clientId: clientId || null,
        color,
        billable: true,
      })
      .then(() => {
        setName("");
        setClientId("");
        // The next project gets the next colour, so two in a row look different.
        const at = COLORS.findIndex(([, value]) => value === color);
        setColor(COLORS[(at + 1) % COLORS.length]![1]);
      })
      .finally(() => setBusy(false));
  };
  const update = (
    projectId: string,
    patch: Parameters<typeof workspaceApi.updateProject>[2],
  ) => workspaceApi.updateProject(id, projectId, patch);

  return (
    <>
      <PageHeader
        title="Projects"
        subtitle="What hours are logged on. A rate per hour gives them a value under Profitability."
      />
      <form
        onSubmit={add}
        className="ops-card mb-4 flex flex-wrap items-center gap-3 p-3"
      >
        <input
          className="ops-input min-w-0 flex-1 basis-52"
          aria-label="Name of a new project"
          placeholder="Name of a new project"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <select
          className="ops-input"
          aria-label="Client"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
        >
          <option value="">No client</option>
          {clients
            .filter((c) => c.status === "ACTIVE")
            .map((c) => (
              <option key={c.localId} value={c.localId}>
                {c.name}
              </option>
            ))}
        </select>
        <div role="radiogroup" aria-label="Colour" className="flex gap-1">
          {COLORS.map(([label, value]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={value === color}
              aria-label={label}
              title={label}
              className={`grid size-7 place-items-center rounded-full border-2 ${
                value === color ? "border-ops-mist-100" : "border-transparent"
              }`}
              onClick={() => setColor(value)}
            >
              <span
                className="size-5 rounded-full"
                style={{ background: value }}
              />
            </button>
          ))}
        </div>
        <button
          type="submit"
          className="ops-btn-primary"
          disabled={busy || !name.trim()}
        >
          Add project
        </button>
      </form>

      {projects.length === 0 ? (
        <EmptyState>No projects yet.</EmptyState>
      ) : (
        <div className="ops-card overflow-x-auto">
          <div
            className={`${COLUMNS} border-b border-ops-ink-600 py-2 text-xs text-ops-mist-300`}
          >
            <span>Project</span>
            <span>Client</span>
            <span>Rate per hour</span>
            <span>Counts as</span>
            <span />
          </div>
          {projects
            .filter((p) => showArchived || p.status === "ACTIVE")
            .map((p) => (
              <div
                key={p.localId}
                className={`${COLUMNS} border-b border-ops-ink-600/50 py-2 last:border-0!`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Dot color={p.color} />
                  <InlineText
                    className="min-w-0 flex-1"
                    label={`Name of ${p.name}`}
                    value={p.name}
                    required
                    onSave={(v) => update(p.localId, { name: v })}
                  />
                </span>
                <select
                  className="ops-inline"
                  aria-label={`Client of ${p.name}`}
                  value={p.clientId ?? ""}
                  onChange={(e) =>
                    void update(p.localId, { clientId: e.target.value || null })
                  }
                >
                  <option value="">No client</option>
                  {clients
                    .filter(
                      (c) => c.status === "ACTIVE" || c.localId === p.clientId,
                    )
                    .map((c) => (
                      <option key={c.localId} value={c.localId}>
                        {c.name}
                      </option>
                    ))}
                </select>
                <InlineText
                  type="number"
                  min={0}
                  placeholder="–"
                  label={`Rate per hour of ${p.name}`}
                  value={p.hourlyRate === null ? "" : String(p.hourlyRate)}
                  onSave={(v) =>
                    update(p.localId, {
                      hourlyRate: v === "" ? null : Math.max(0, Number(v)),
                    })
                  }
                />
                <select
                  className="ops-inline"
                  aria-label={`Whether ${p.name} is billable`}
                  value={p.billable ? "yes" : "no"}
                  onChange={(e) =>
                    void update(p.localId, {
                      billable: e.target.value === "yes",
                    })
                  }
                >
                  <option value="yes">Billable</option>
                  <option value="no">Not billable</option>
                </select>
                <ArchiveToggle
                  name={p.name}
                  status={p.status}
                  onChange={(status) => update(p.localId, { status })}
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
