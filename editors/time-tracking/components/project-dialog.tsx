import { Check } from "lucide-react";
import type { Project } from "document-models/timetracking-workspace";
import { useState, type SubmitEvent } from "react";
import { workspaceApi, type ProjectValues } from "../lib/api.js";
import { changed, isEmpty } from "../lib/changed.js";
import { nextColor, PROJECT_COLORS } from "../lib/colors.js";
import { useWorkspace } from "../lib/space.js";
import { useBusy } from "../lib/use-busy.js";
import { Modal } from "./modal.js";
import { ClientPicker } from "./pickers.js";

const numberIn = (text: string) => (text.trim() ? Number(text) : null);

/** Makes a project, or changes one. */
export function ProjectDialog({
  project,
  onClose,
}: {
  /** As it is when the dialog opens. */
  project?: Project;
  onClose: () => void;
}) {
  const { id, projects, currency } = useWorkspace();
  const [values, setValues] = useState<ProjectValues>(
    () =>
      project ?? {
        name: "",
        color: nextColor(projects),
        clientId: null,
        billable: true,
        hourlyRate: null,
        estimatedHours: null,
      },
  );
  const [busy, run] = useBusy();
  const change = (patch: Partial<ProjectValues>) =>
    setValues((v) => ({ ...v, ...patch }));
  const name = values.name.trim();
  const isAt = (p: Pick<Project, "name" | "clientId">) =>
    p.name.toLowerCase() === name.toLowerCase() &&
    (p.clientId ?? null) === (values.clientId ?? null);
  // Two clients may each have a “Website”, and what is there already may stay.
  const taken =
    !(project && isAt(project)) &&
    projects.some((p) => p.id !== project?.id && isAt(p));

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || !name || taken) return;
    const { color, clientId, billable, hourlyRate, estimatedHours } = values;
    const next: ProjectValues = {
      name,
      color,
      clientId: clientId ?? null,
      billable,
      hourlyRate: hourlyRate ?? null,
      estimatedHours: estimatedHours ?? null,
    };
    run(async () => {
      if (!project) await workspaceApi.addProject(id, next);
      else {
        const patch = changed(project, next);
        if (!isEmpty(patch))
          await workspaceApi.updateProject(id, project.id, patch);
      }
      onClose();
    });
  };

  return (
    <Modal title={project ? "Edit project" : "New project"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="tt-field">
          Name
          <input
            autoFocus
            required
            className="tt-input"
            aria-invalid={taken}
            value={values.name}
            onChange={(e) => change({ name: e.target.value })}
          />
          {taken && (
            <span className="text-tt-bad">
              {values.clientId
                ? "This client has a project with this name already."
                : "There is a project with this name already."}
            </span>
          )}
        </label>
        <fieldset className="tt-field">
          <legend className="mb-1.5">Color</legend>
          <div className="flex flex-wrap gap-1.5">
            {PROJECT_COLORS.map(([colorName, color]) => (
              <button
                key={color}
                type="button"
                aria-label={colorName}
                title={colorName}
                aria-pressed={values.color === color}
                className="grid size-8 place-items-center rounded-full text-white"
                style={{ background: color }}
                onClick={() => change({ color })}
              >
                {values.color === color && <Check size={16} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="tt-field">
          Client
          <ClientPicker
            value={values.clientId}
            onPick={(clientId) => change({ clientId })}
          />
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="size-4 accent-tt-accent"
            checked={values.billable}
            onChange={(e) => change({ billable: e.target.checked })}
          />
          New time on it is billable
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="tt-field">
            Hourly rate ({currency})
            <input
              type="number"
              min={0}
              step="any"
              className="tt-input"
              placeholder="None"
              value={values.hourlyRate ?? ""}
              onChange={(e) => change({ hourlyRate: numberIn(e.target.value) })}
            />
          </label>
          <label className="tt-field">
            Estimate (hours)
            <input
              type="number"
              min={0}
              step="any"
              className="tt-input"
              placeholder="None"
              value={values.estimatedHours ?? ""}
              onChange={(e) =>
                change({ estimatedHours: numberIn(e.target.value) })
              }
            />
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="tt-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="tt-btn-primary"
            disabled={busy || !name || taken}
          >
            {project ? "Save" : "Create project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
