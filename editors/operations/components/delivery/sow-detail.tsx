import { useSetSelectedNode } from "@powerhousedao/reactor-browser";
import { ExternalLink } from "lucide-react";
import { useMemo, useState, type SubmitEvent } from "react";
import { sowApi, workspaceApi } from "../../lib/api.js";
import {
  computeProjectHours,
  DELIVERABLE_STATUS,
  SOW_STATUS,
} from "../../lib/delivery.js";
import { useTimesheets, useWorkspace } from "../../lib/hooks.js";
import type {
  DeliverableStatus,
  ScopeOfWorkDoc,
  SowDeliverable,
  SowProject,
  SowStatus,
} from "../../lib/types.js";
import { Field, SavedField } from "../fields.js";
import { InlineText } from "../ui.js";

/** One scope of work: its projects, each with its hours and its deliverables. */
export function SowDetail({ sow }: { sow: ScopeOfWorkDoc }) {
  const openDocument = useSetSelectedNode();
  const inProject = new Set(sow.projects.flatMap((p) => p.deliverables));
  const loose = sow.deliverables.filter((d) => !inProject.has(d.id));

  return (
    <div className="flex flex-col gap-5">
      <div className="ops-card flex flex-col gap-4 p-4 md:p-5!">
        <div className="grid gap-3 md:grid-cols-[1fr_11rem]!">
          <SavedField
            label="Title"
            value={sow.title}
            required
            onSave={(title) => sowApi.editScopeOfWork(sow.id, { title })}
          />
          <Field label="Status">
            <select
              className="ops-input"
              value={sow.status}
              onChange={(e) =>
                void sowApi.editScopeOfWork(sow.id, {
                  status: e.target.value as SowStatus,
                })
              }
            >
              {SOW_STATUS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <SavedField
          label="Description"
          multiline
          value={sow.description}
          onSave={(description) =>
            sowApi.editScopeOfWork(sow.id, { description })
          }
        />
        <button
          type="button"
          className="ops-link flex items-center gap-1.5 self-start"
          onClick={() => openDocument(sow.id)}
        >
          <ExternalLink size={14} /> Open the full scope, with budgets and
          roadmaps
        </button>
      </div>
      {sow.projects.map((project) => (
        <ProjectCard key={project.id} sow={sow} project={project} />
      ))}
      {(loose.length > 0 || sow.projects.length === 0) && (
        <section className="ops-card overflow-hidden">
          <h2 className="border-b border-ops-ink-600 px-4 py-2.5 font-semibold text-ops-mist-100">
            {sow.projects.length === 0
              ? "Deliverables"
              : "Deliverables without a project"}
          </h2>
          <Deliverables sow={sow} deliverables={loose} projectId={null} />
        </section>
      )}
      <AddProject sow={sow} />
    </div>
  );
}

function ProjectCard({
  sow,
  project,
}: {
  sow: ScopeOfWorkDoc;
  project: SowProject;
}) {
  const { data: workspace } = useWorkspace();
  const { data: timesheets } = useTimesheets();
  const hours = useMemo(
    () =>
      computeProjectHours(sow, workspace?.projects ?? [], timesheets).find(
        (h) => h.projectId === project.id,
      ),
    [sow, workspace, timesheets, project.id],
  );
  const linked = workspace?.projects.filter(
    (p) => p.sowProjectId === project.id,
  );
  const budget = hours?.budgetedHours ?? 0;
  const spent = hours?.trackedHours ?? 0;
  const over = budget > 0 && spent > budget;

  const link = async (localId: string) => {
    if (!workspace) return;
    for (const p of linked ?? [])
      if (p.localId !== localId)
        await workspaceApi.updateProject(workspace.id, p.localId, {
          sowProjectId: null,
        });
    if (localId)
      await workspaceApi.updateProject(workspace.id, localId, {
        sowProjectId: project.id,
      });
  };

  return (
    <section className="ops-card overflow-hidden">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-ops-ink-600 px-4 py-3">
        <h2 className="min-w-0 font-semibold text-ops-mist-100">
          {project.title}
          <span className="ml-2 text-xs font-normal text-ops-mist-300">
            {project.code}
          </span>
        </h2>
        <label className="flex items-center gap-2 text-xs text-ops-mist-300">
          Hours logged on
          <select
            className="ops-input py-1 text-xs"
            value={linked?.[0]?.localId ?? ""}
            onChange={(e) => void link(e.target.value)}
          >
            <option value="">
              {hours?.matchedBy === "name" ? "Same name" : "No project"}
            </option>
            {workspace?.projects
              .filter((p) => p.status === "ACTIVE" || linked?.includes(p))
              .map((p) => (
                <option key={p.localId} value={p.localId}>
                  {p.name}
                </option>
              ))}
          </select>
        </label>
        <div className="w-full">
          <div className="mb-1 flex justify-between text-xs">
            <span className={over ? "font-semibold text-ops-bad" : ""}>
              {spent.toFixed(1)} h logged
              {over && `, ${(spent - budget).toFixed(1)} h over budget`}
            </span>
            <span>
              {budget > 0 ? `${budget} h budgeted` : "No hours budgeted"}
            </span>
          </div>
          <Bar
            percent={budget > 0 ? (spent / budget) * 100 : 0}
            color={over ? "var(--color-ops-bad)" : "var(--color-ops-magenta)"}
          />
        </div>
      </header>
      <Deliverables
        sow={sow}
        deliverables={project.deliverables.flatMap(
          (id) => sow.deliverables.find((d) => d.id === id) ?? [],
        )}
        projectId={project.id}
      />
    </section>
  );
}

function Bar({ percent, color }: { percent: number; color: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-ops-ink-600">
      <div
        className="h-full rounded-full"
        style={{
          width: `${Math.min(100, Math.max(0, percent))}%`,
          background: color,
        }}
      />
    </div>
  );
}

function Deliverables({
  sow,
  deliverables,
  projectId,
}: {
  sow: ScopeOfWorkDoc;
  deliverables: SowDeliverable[];
  projectId: string | null;
}) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    void sowApi
      .addDeliverable(sow.id, { projectId, title: title.trim() })
      .then(() => setTitle(""))
      .finally(() => setBusy(false));
  };
  return (
    <div>
      {deliverables.map((d) => (
        <DeliverableRow key={d.id} sow={sow} deliverable={d} />
      ))}
      <form onSubmit={add} className="flex gap-2 px-4 py-3">
        <input
          className="ops-input min-w-0 flex-1"
          aria-label="A new deliverable"
          placeholder="A new deliverable"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          type="submit"
          className="ops-btn-ghost"
          disabled={busy || !title.trim()}
        >
          Add
        </button>
      </form>
    </div>
  );
}

function DeliverableRow({
  sow,
  deliverable: d,
}: {
  sow: ScopeOfWorkDoc;
  deliverable: SowDeliverable;
}) {
  const { data: workspace } = useWorkspace();
  const members = (workspace?.members ?? []).filter(
    (m) => m.status !== "ARCHIVED",
  );
  const owner = members.find(
    (m) =>
      m.localId === d.owner ||
      m.name.toLowerCase() === d.ownerName?.toLowerCase(),
  );
  const closed = d.status === "CANCELED" || d.status === "WONT_DO";
  return (
    <div className="grid grid-cols-2 items-center gap-x-3 gap-y-2 border-b border-ops-ink-600/50 px-4 py-2.5 md:grid-cols-[minmax(0,1fr)_9rem_8rem_6.5rem_6.5rem]!">
      <div className="col-span-2 min-w-0 md:col-span-1!">
        <InlineText
          label={`Title of ${d.title}`}
          className="-ml-2"
          value={d.title}
          required
          onSave={(title) => sowApi.editDeliverable(sow.id, d.id, { title })}
        />
      </div>
      <select
        className="ops-inline"
        aria-label={`Who does ${d.title}`}
        value={owner?.localId ?? (d.owner ? "other" : "")}
        onChange={(e) => {
          const next = members.find((m) => m.localId === e.target.value);
          void sowApi.assign(
            sow,
            d.id,
            next ? { id: next.localId, name: next.name } : null,
          );
        }}
      >
        <option value="">Nobody yet</option>
        {d.owner && !owner && <option value="other">{d.ownerName}</option>}
        {members.map((m) => (
          <option key={m.localId} value={m.localId}>
            {m.name}
          </option>
        ))}
      </select>
      <select
        className="ops-inline"
        aria-label={`Status of ${d.title}`}
        value={d.status}
        onChange={(e) =>
          void sowApi.editDeliverable(sow.id, d.id, {
            status: e.target.value as DeliverableStatus,
          })
        }
      >
        {DELIVERABLE_STATUS.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      <Unit label="% done">
        {closed ? (
          <span className="px-2">{d.progressPercent ?? 0}</span>
        ) : (
          <InlineText
            type="number"
            min={0}
            className="text-right"
            label={`How far ${d.title} is, in percent`}
            value={String(d.progressPercent ?? 0)}
            required
            onSave={(v) =>
              sowApi.setDeliverableProgress(
                sow.id,
                d.id,
                Math.max(0, Math.min(100, Number(v) || 0)),
              )
            }
          />
        )}
      </Unit>
      <Unit label="h budget">
        <InlineText
          type="number"
          min={0}
          className="text-right"
          label={`Hours budgeted for ${d.title}`}
          value={
            d.budgetAnchor?.unit === "Hours" && d.budgetAnchor.quantity
              ? String(d.budgetAnchor.quantity)
              : ""
          }
          placeholder="–"
          onSave={(v) =>
            sowApi.setBudgetedHours(sow.id, d.id, Math.max(0, Number(v) || 0))
          }
        />
      </Unit>
    </div>
  );
}

function Unit({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <span className="flex items-center gap-1 text-xs whitespace-nowrap text-ops-mist-300">
      <span className="min-w-0 flex-1 text-right">{children}</span>
      {label}
    </span>
  );
}

function AddProject({ sow }: { sow: ScopeOfWorkDoc }) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    void sowApi
      .addProject(sow.id, {
        title: title.trim(),
        code: `P${sow.projects.length + 1}`,
      })
      .then(() => setTitle(""))
      .finally(() => setBusy(false));
  };
  return (
    <form onSubmit={add} className="flex gap-2">
      <input
        className="ops-input min-w-0 flex-1"
        aria-label="A new project in this scope"
        placeholder="A new project in this scope"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <button
        type="submit"
        className="ops-btn-ghost"
        disabled={busy || !title.trim()}
      >
        Add project
      </button>
    </form>
  );
}
