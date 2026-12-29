import { useState, type SubmitEvent } from "react";
import { leadApi } from "../../lib/api.js";
import { PRIORITIES, SOURCES, STAGES } from "../../lib/sales.js";
import type { Lead, WorkspaceClient } from "../../lib/types.js";
import { ChipPicker, Field, SavedField } from "../fields.js";
import { Confirm } from "../modal.js";
import { Panel } from "../panel.js";

const ACTIVITIES = {
  NOTE: "Note",
  CALL: "Call",
  EMAIL: "Email",
  MEETING: "Meeting",
} as const;
type Activity = keyof typeof ACTIVITIES;

export function LeadDetail({
  lead,
  funnelId,
  clients,
  memberNames,
  isProject,
  onClose,
  onConvert,
}: {
  lead: Lead;
  funnelId: string;
  clients: WorkspaceClient[];
  memberNames: string[];
  /** Whether the lead was made a project before. */
  isProject: boolean;
  onClose: () => void;
  onConvert: () => Promise<void>;
}) {
  const [type, setType] = useState<Activity>("NOTE");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const patch = (change: Parameters<typeof leadApi.updateLead>[2]) =>
    leadApi.updateLead(funnelId, lead.id, change);
  const during = (work: Promise<unknown>) => {
    setBusy(true);
    void work.finally(() => setBusy(false));
  };

  const log = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy) return;
    during(
      leadApi
        .addActivity(funnelId, lead.id, { type, note: note.trim() || null })
        .then(() => setNote("")),
    );
  };

  return (
    <Panel
      title={lead.name}
      subtitle={`Last changed ${new Date(lead.updatedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`}
      onClose={onClose}
    >
      <ChipPicker
        label="Stage"
        options={STAGES}
        value={lead.stage}
        onPick={(stage) => leadApi.moveLead(funnelId, lead.id, stage)}
      />
      <ChipPicker
        label="Priority"
        options={PRIORITIES}
        value={lead.priority}
        onPick={(priority) => patch({ priority })}
      />
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <SavedField
            label="What is it about?"
            value={lead.name}
            required
            onSave={(name) => patch({ name })}
          />
        </div>
        <SavedField
          label="Company"
          value={lead.company ?? ""}
          suggestions={clients.map((c) => c.name)}
          onSave={(company) =>
            patch({
              company: company || null,
              clientId:
                clients.find(
                  (c) => c.name.toLowerCase() === company.toLowerCase(),
                )?.localId ?? null,
            })
          }
        />
        <SavedField
          label="Worth in dollars"
          type="number"
          value={
            lead.estimatedValue === null ? "" : String(lead.estimatedValue)
          }
          onSave={(value) =>
            patch({ estimatedValue: value === "" ? null : Number(value) })
          }
        />
        <SavedField
          label="Email"
          type="email"
          value={lead.email ?? ""}
          onSave={(email) => patch({ email: email || null })}
        />
        <SavedField
          label="Phone"
          type="tel"
          value={lead.phone ?? ""}
          onSave={(phone) => patch({ phone: phone || null })}
        />
        <SavedField
          label="Owner"
          value={lead.owner ?? ""}
          suggestions={memberNames}
          onSave={(owner) => patch({ owner: owner || null })}
        />
        <Field label="Came from">
          <select
            className="ops-input"
            value={lead.source}
            onChange={(e) =>
              void patch({ source: e.target.value as Lead["source"] })
            }
          >
            {SOURCES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <SavedField
        label="Notes"
        multiline
        value={lead.notes ?? ""}
        onSave={(notes) => patch({ notes: notes || null })}
      />

      <section>
        <h3 className="ops-label mb-2">What happened</h3>
        <form onSubmit={log} className="flex flex-wrap gap-2">
          <select
            className="ops-input"
            aria-label="Kind"
            value={type}
            onChange={(e) => setType(e.target.value as Activity)}
          >
            {Object.entries(ACTIVITIES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <input
            className="ops-input min-w-0 flex-1 basis-40"
            aria-label="What happened"
            required={type === "NOTE"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button type="submit" className="ops-btn-ghost" disabled={busy}>
            Add
          </button>
        </form>
        <ul className="mt-3 flex flex-col gap-3">
          {[...lead.activities]
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
            .map((activity) => (
              <li key={activity.id}>
                <div className="text-xs text-ops-mist-300">
                  {ACTIVITIES[activity.type as Activity] ?? activity.type} ·{" "}
                  {new Date(activity.timestamp).toLocaleString([], {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </div>
                {activity.note && (
                  <div className="text-ops-mist-100">{activity.note}</div>
                )}
              </li>
            ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ops-ink-600 pt-4">
        {isProject ? (
          <span className="text-ops-mist-300">Already a project.</span>
        ) : (
          <button
            type="button"
            className="ops-btn-primary"
            disabled={busy}
            onClick={() => during(onConvert())}
          >
            Won: make it a project
          </button>
        )}
        <button
          type="button"
          className="ops-btn text-ops-bad"
          disabled={busy}
          onClick={() => setDeleting(true)}
        >
          Delete
        </button>
      </div>
      {deleting && (
        <Confirm
          title={`Delete “${lead.name}”?`}
          action="Delete lead"
          onClose={() => setDeleting(false)}
          onConfirm={() =>
            during(leadApi.deleteLead(funnelId, lead.id).then(onClose))
          }
        >
          Its notes and history go with it. To keep them, move it to Lost.
        </Confirm>
      )}
    </Panel>
  );
}
