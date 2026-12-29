import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import {
  convertLeadToProject,
  ensureLeadFunnel,
  leadApi,
} from "../../lib/api.js";
import { useAuth } from "../../lib/auth.js";
import { plural } from "../../lib/format.js";
import { useLeadFunnel, useWorkspace } from "../../lib/hooks.js";
import {
  PRIORITIES,
  STAGES,
  formatMoney,
  priorityLabel,
} from "../../lib/sales.js";
import { toast } from "../../lib/toast.js";
import type { Lead, LeadStage } from "../../lib/types.js";
import { Field } from "../fields.js";
import { Modal } from "../modal.js";
import { PageHeader } from "../ui.js";
import { LeadDetail } from "./lead-detail.js";

const worth = (leads: readonly Lead[]) =>
  leads.reduce((sum, l) => sum + (l.estimatedValue ?? 0), 0);
const isClosed = (lead: Lead) => lead.stage === "WON" || lead.stage === "LOST";

/** The pipeline as a board. A card is dragged to another stage, or opened to change it. */
export function SalesBoard() {
  const { data: funnel } = useLeadFunnel();
  const { data: workspace } = useWorkspace();
  const [openId, setOpenId] = useState<string>();
  const [dragged, setDragged] = useState<string>();
  const [over, setOver] = useState<LeadStage>();
  const [adding, setAdding] = useState(false);

  const leads = funnel?.leads ?? [];
  const clients = workspace?.clients ?? [];
  const open = leads.find((l) => l.id === openId);
  const clientIdOf = (company: string | null) =>
    clients.find((c) => c.name.toLowerCase() === company?.toLowerCase())
      ?.localId ?? null;
  const projectOf = (lead: Lead) =>
    workspace?.projects.find(
      (p) => p.name === lead.name && p.clientId === lead.clientId,
    );

  const convert = async (lead: Lead) => {
    if (!workspace || !funnel) return;
    const { clientId } = await convertLeadToProject(workspace.id, {
      clientId: lead.clientId,
      clientName: lead.company,
      projectName: lead.name,
    });
    if (clientId !== lead.clientId)
      await leadApi.updateLead(funnel.id, lead.id, { clientId });
    if (lead.stage !== "WON") await leadApi.moveLead(funnel.id, lead.id, "WON");
    toast(
      `“${lead.name}” is a project now. Hours can be logged on it.`,
      "success",
    );
  };

  const drop = (stage: LeadStage) => {
    const lead = leads.find((l) => l.id === dragged);
    setOver(undefined);
    setDragged(undefined);
    if (funnel && lead && lead.stage !== stage)
      void leadApi.moveLead(funnel.id, lead.id, stage);
  };

  return (
    <>
      <PageHeader
        title="Sales pipeline"
        subtitle={`${plural(leads.length, "lead")} · ${formatMoney(worth(leads.filter((l) => !isClosed(l))))} open · ${formatMoney(worth(leads.filter((l) => l.stage === "WON")))} won`}
        action={
          <button
            type="button"
            className="ops-btn-primary"
            onClick={() => setAdding(true)}
          >
            <Plus size={16} /> New lead
          </button>
        }
      />
      {adding && (
        <AddLead
          clientNames={clients.map((c) => c.name)}
          memberNames={workspace?.members.map((m) => m.name) ?? []}
          onClose={() => setAdding(false)}
          onAdd={async (input) => {
            const id = funnel?.id ?? (await ensureLeadFunnel("Sales pipeline"));
            await leadApi.addLead(id, {
              ...input,
              clientId: clientIdOf(input.company),
            });
          }}
        />
      )}
      <div className="flex gap-3 overflow-x-auto pb-3">
        {STAGES.map((stage) => {
          const cards = leads.filter((l) => l.stage === stage.key);
          return (
            <section
              key={stage.key}
              aria-label={stage.label}
              className={`flex min-h-64 w-60 flex-none flex-col rounded-xl border xl:w-auto! xl:min-w-0! xl:flex-1! ${
                over === stage.key
                  ? "border-ops-magenta bg-ops-ink-700"
                  : "border-transparent bg-ops-ink-700/60"
              }`}
              onDragOver={(event) => {
                if (!dragged) return;
                event.preventDefault();
                setOver(stage.key);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node))
                  setOver(undefined);
              }}
              onDrop={() => drop(stage.key)}
            >
              <header className="flex items-center gap-2 px-3 py-2.5">
                <span
                  className="size-2.5 flex-none rounded-full"
                  style={{ background: stage.color }}
                />
                <h2 className="truncate font-semibold text-ops-mist-100">
                  {stage.label}
                </h2>
                <span className="text-ops-mist-300">{cards.length}</span>
                <span className="ml-auto text-xs text-ops-mist-300 tabular-nums">
                  {worth(cards) > 0 && formatMoney(worth(cards))}
                </span>
              </header>
              <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
                {cards.map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", lead.name);
                      setDragged(lead.id);
                    }}
                    onDragEnd={() => {
                      setDragged(undefined);
                      setOver(undefined);
                    }}
                    onClick={() => setOpenId(lead.id)}
                    className={`ops-card p-3 text-left hover:border-ops-ink-500! ${
                      dragged === lead.id ? "opacity-50" : ""
                    }`}
                  >
                    <span className="block font-semibold text-ops-mist-100">
                      {lead.name}
                    </span>
                    {lead.company && (
                      <span className="block truncate text-xs text-ops-mist-300">
                        {lead.company}
                      </span>
                    )}
                    <span className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span className="text-ops-mist-100 tabular-nums">
                        {formatMoney(lead.estimatedValue)}
                      </span>
                      {lead.priority !== "MEDIUM" && (
                        <span
                          className={
                            lead.priority === "HIGH"
                              ? "font-semibold text-ops-bad"
                              : "text-ops-mist-300"
                          }
                        >
                          {priorityLabel(lead.priority)}
                        </span>
                      )}
                      {lead.owner && (
                        <span className="truncate text-ops-mist-300">
                          {lead.owner}
                        </span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {open && funnel && (
        <LeadDetail
          key={open.id}
          lead={open}
          funnelId={funnel.id}
          clients={clients}
          memberNames={workspace?.members.map((m) => m.name) ?? []}
          isProject={!!projectOf(open)}
          onClose={() => setOpenId(undefined)}
          onConvert={() => convert(open)}
        />
      )}
    </>
  );
}

function AddLead({
  clientNames,
  memberNames,
  onAdd,
  onClose,
}: {
  clientNames: string[];
  memberNames: string[];
  onAdd: (input: Parameters<typeof leadApi.addLead>[1]) => Promise<void>;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim() || null;
    const value = text("value");
    setBusy(true);
    void onAdd({
      name: text("name") ?? "",
      company: text("company"),
      clientId: null,
      email: null,
      phone: null,
      source: "OTHER",
      priority: text("priority") as Lead["priority"],
      estimatedValue: value === null ? null : Number(value),
      owner: text("owner"),
      notes: null,
    })
      .then(onClose)
      .finally(() => setBusy(false));
  };
  return (
    <Modal title="New lead" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="What is it about?">
          <input
            autoFocus
            required
            pattern=".*\S.*"
            name="name"
            className="ops-input"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Company">
            <input
              name="company"
              className="ops-input w-full"
              list="ops-lead-clients"
            />
          </Field>
          <Field label="Worth in dollars">
            <input
              name="value"
              type="number"
              min="0"
              step="any"
              className="ops-input w-full"
            />
          </Field>
          <Field label="Owner">
            <input
              name="owner"
              className="ops-input w-full"
              list="ops-lead-members"
              defaultValue={user?.name ?? ""}
            />
          </Field>
          <Field label="Priority">
            <select
              name="priority"
              className="ops-input w-full"
              defaultValue="MEDIUM"
            >
              {PRIORITIES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <datalist id="ops-lead-clients">
          {clientNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <datalist id="ops-lead-members">
          {memberNames.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <div className="flex justify-end gap-2">
          <button type="button" className="ops-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ops-btn-primary" disabled={busy}>
            Add lead
          </button>
        </div>
      </form>
    </Modal>
  );
}
