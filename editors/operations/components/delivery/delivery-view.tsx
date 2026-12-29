import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { createScopeOfWork } from "../../lib/api.js";
import { SOW_STATUS } from "../../lib/delivery.js";
import { plural } from "../../lib/format.js";
import { useScopesOfWork } from "../../lib/hooks.js";
import { statusMeta } from "../../lib/billing.js";
import { Field } from "../fields.js";
import { Modal } from "../modal.js";
import { EmptyState, PageHeader } from "../ui.js";
import { SowDetail } from "./sow-detail.js";

export function DeliveryView() {
  const { data: scopes } = useScopesOfWork();
  const [picked, setPicked] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const open = scopes.find((s) => s.id === picked) ?? scopes[0];

  const create = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    void createScopeOfWork(title.trim())
      .then((id) => {
        setPicked(id);
        setTitle("");
        setAdding(false);
      })
      .finally(() => setBusy(false));
  };

  return (
    <>
      <PageHeader
        title="Scopes of work"
        subtitle="What was promised, how far it is, and the hours it takes against its budget."
        action={
          <button
            type="button"
            className="ops-btn-primary"
            onClick={() => setAdding(true)}
          >
            <Plus size={16} /> New scope
          </button>
        }
      />
      {adding && (
        <Modal title="New scope of work" onClose={() => setAdding(false)}>
          <form onSubmit={create} className="flex flex-col gap-4">
            <Field label="Title">
              <input
                autoFocus
                required
                className="ops-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="ops-btn-ghost"
                onClick={() => setAdding(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="ops-btn-primary"
                disabled={busy || !title.trim()}
              >
                Create scope
              </button>
            </div>
          </form>
        </Modal>
      )}
      {!open ? (
        <EmptyState>
          No scopes of work yet. A scope lists the projects and deliverables you
          agreed on.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row! lg:gap-6!">
          {scopes.length > 1 && (
            <div className="flex flex-none gap-2 overflow-x-auto lg:w-56! lg:flex-col!">
              {scopes.map((s) => {
                const status = statusMeta(SOW_STATUS, s.status);
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={s.id === open.id}
                    onClick={() => setPicked(s.id)}
                    className={`ops-card w-52 flex-none px-3 py-2.5 text-left lg:w-auto! ${
                      s.id === open.id
                        ? "border-ops-mist-300"
                        : "hover:border-ops-ink-500!"
                    }`}
                  >
                    <span className="block truncate font-medium text-ops-mist-100">
                      {s.title || "Untitled"}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 text-xs text-ops-mist-300">
                      <span
                        className="size-2 flex-none rounded-full"
                        style={{ background: status.color }}
                      />
                      <span className="truncate">
                        {status.label} ·{" "}
                        {plural(s.deliverables.length, "deliverable")}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <SowDetail key={open.id} sow={open} />
          </div>
        </div>
      )}
    </>
  );
}
