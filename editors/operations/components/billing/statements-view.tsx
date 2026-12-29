import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { sameAddress } from "../../lib/address.js";
import { createBillingStatement, statementApi } from "../../lib/api.js";
import {
  CURRENCIES,
  STATEMENT_STATUS,
  formatAmount,
  statusMeta,
} from "../../lib/billing.js";
import { plural } from "../../lib/format.js";
import {
  useBillingStatements,
  useTimesheets,
  useWorkspace,
} from "../../lib/hooks.js";
import type {
  BillingStatementDoc,
  BillingStatementStatus,
  BillingUnit,
} from "../../lib/types.js";
import { Field, SavedField, StatusChip } from "../fields.js";
import { Modal } from "../modal.js";
import { Panel } from "../panel.js";
import { EmptyState, PageHeader } from "../ui.js";
import { Lines } from "./invoices-view.js";
import { TrackedHours } from "./tracked-hours.js";

const UNITS: Record<BillingUnit, string> = {
  HOUR: "Hour",
  DAY: "Day",
  MINUTE: "Minute",
  UNIT: "Piece",
};
const COLUMNS =
  "grid w-full min-w-[36rem] grid-cols-[minmax(10rem,1fr)_8rem_8rem_9rem] items-center gap-3 px-4";

export function StatementsView() {
  const { data: statements } = useBillingStatements();
  const [openId, setOpenId] = useState<string>();
  const [adding, setAdding] = useState(false);
  const open = statements.find((s) => s.id === openId);

  return (
    <>
      <PageHeader
        title="Billing statements"
        subtitle={`What each contributor is owed, in money and in POWT tokens. ${plural(statements.length, "statement")}.`}
        action={
          <button
            type="button"
            className="ops-btn-primary"
            onClick={() => setAdding(true)}
          >
            <Plus size={16} /> New statement
          </button>
        }
      />
      {adding && (
        <CreateStatement
          onClose={() => setAdding(false)}
          onCreated={(id) => {
            setAdding(false);
            setOpenId(id);
          }}
        />
      )}
      {statements.length === 0 ? (
        <EmptyState>
          No statements yet. Make one per contributor and fill it from their
          logged hours.
        </EmptyState>
      ) : (
        <div className="ops-card overflow-x-auto">
          <div
            className={`${COLUMNS} border-b border-ops-ink-600 py-2 text-xs text-ops-mist-300`}
          >
            <span>Contributor</span>
            <span className="text-right">Money</span>
            <span className="text-right">POWT</span>
            <span>Status</span>
          </div>
          {statements.map((statement) => (
            <button
              key={statement.id}
              type="button"
              onClick={() => setOpenId(statement.id)}
              className={`${COLUMNS} border-b border-ops-ink-600/50 py-2.5 text-left last:border-0! hover:bg-ops-ink-700/50!`}
            >
              <span className="truncate font-medium text-ops-mist-100">
                {statement.contributor || "No name"}
              </span>
              <span className="text-right tabular-nums">
                {formatAmount(statement.totalCash, statement.currency)}
              </span>
              <span className="text-right tabular-nums">
                {formatAmount(statement.totalPowt)}
              </span>
              <span>
                <StatusChip
                  {...statusMeta(STATEMENT_STATUS, statement.status)}
                />
              </span>
            </button>
          ))}
        </div>
      )}
      {open && (
        <StatementDetail
          key={open.id}
          statement={open}
          onClose={() => setOpenId(undefined)}
        />
      )}
    </>
  );
}

function CreateStatement({
  onCreated,
  onClose,
}: {
  onCreated: (id: string) => void;
  onClose: () => void;
}) {
  const { data: workspace } = useWorkspace();
  const [contributor, setContributor] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [busy, setBusy] = useState(false);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    void createBillingStatement({ contributor: contributor.trim(), currency })
      .then(onCreated)
      .finally(() => setBusy(false));
  };
  return (
    <Modal title="New statement" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label="Contributor">
            <input
              autoFocus
              required
              className="ops-input"
              list="ops-statement-members"
              value={contributor}
              onChange={(e) => setContributor(e.target.value)}
            />
          </Field>
          <Field label="Currency">
            <select
              className="ops-input"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <datalist id="ops-statement-members">
          {workspace?.members.map((m) => (
            <option key={m.localId} value={m.name} />
          ))}
        </datalist>
        <div className="flex justify-end gap-2">
          <button type="button" className="ops-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ops-btn-primary" disabled={busy}>
            Create statement
          </button>
        </div>
      </form>
    </Modal>
  );
}

function StatementDetail({
  statement,
  onClose,
}: {
  statement: BillingStatementDoc;
  onClose: () => void;
}) {
  const { data: workspace } = useWorkspace();
  const { data: timesheets } = useTimesheets();
  const [hours, setHours] = useState(false);
  const [busy, setBusy] = useState(false);
  const member = workspace?.members.find(
    (m) => m.name.toLowerCase() === (statement.contributor ?? "").toLowerCase(),
  );
  const entries = timesheets
    .filter((sheet) => sameAddress(sheet.ownerAddress, member?.address))
    .flatMap((sheet) => sheet.entries);
  const paid = statement.status === "PAID";

  return (
    <Panel
      title={statement.contributor || "Statement"}
      subtitle={`${formatAmount(statement.totalCash, statement.currency)} and ${formatAmount(statement.totalPowt)} POWT`}
      onClose={onClose}
    >
      <Field label="Status">
        <select
          className="ops-input"
          value={statement.status}
          onChange={(e) =>
            void statementApi.setStatus(
              statement.id,
              e.target.value as BillingStatementStatus,
            )
          }
        >
          {STATEMENT_STATUS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <section>
        <h3 className="ops-label mb-2">Lines</h3>
        <Lines
          lines={statement.lineItems.map((line) => ({
            id: line.id,
            description: line.description,
            detail: `${line.quantity} × ${UNITS[line.unit].toLowerCase()} at ${formatAmount(line.unitPriceCash)}${
              line.unitPricePwt
                ? ` and ${formatAmount(line.unitPricePwt)} POWT`
                : ""
            }`,
            total: `${formatAmount(line.totalPriceCash)}${
              line.totalPricePwt
                ? ` + ${formatAmount(line.totalPricePwt)} POWT`
                : ""
            }`,
          }))}
          onDelete={
            paid
              ? undefined
              : (id) => statementApi.deleteLineItem(statement.id, id)
          }
        />
        {!paid && (
          <>
            <form
              className="mt-3 grid grid-cols-2 items-end gap-2 sm:grid-cols-4!"
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const data = new FormData(form);
                const numberOf = (name: string) => Number(data.get(name)) || 0;
                setBusy(true);
                void statementApi
                  .addLineItems(statement.id, [
                    {
                      description: String(data.get("description")).trim(),
                      quantity: numberOf("quantity"),
                      unit: String(data.get("unit")) as BillingUnit,
                      unitPriceCash: numberOf("cash"),
                      unitPricePwt: numberOf("powt"),
                    },
                  ])
                  .then(() => form.reset())
                  .finally(() => setBusy(false));
              }}
            >
              <input
                required
                name="description"
                className="ops-input col-span-full"
                aria-label="What a new line is for"
                placeholder="What is it for?"
              />
              <Field label="Quantity">
                <input
                  required
                  name="quantity"
                  type="number"
                  min="0"
                  step="any"
                  defaultValue="1"
                  className="ops-input w-full"
                />
              </Field>
              <Field label="Unit">
                <select name="unit" className="ops-input w-full">
                  {Object.entries(UNITS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Money each">
                <input
                  name="cash"
                  type="number"
                  min="0"
                  step="any"
                  className="ops-input w-full"
                />
              </Field>
              <Field label="POWT each">
                <input
                  name="powt"
                  type="number"
                  min="0"
                  step="any"
                  className="ops-input w-full"
                />
              </Field>
              <button
                type="submit"
                className="ops-btn-ghost col-span-full justify-self-start"
                disabled={busy}
              >
                Add line
              </button>
            </form>
            {member && (
              <button
                type="button"
                className="ops-link mt-3"
                onClick={() => setHours(true)}
              >
                Add {member.name}’s logged hours
              </button>
            )}
          </>
        )}
      </section>
      <SavedField
        label="Notes"
        multiline
        value={statement.notes ?? ""}
        onSave={(notes) => statementApi.editStatement(statement.id, { notes })}
      />
      {hours && (
        <TrackedHours
          entries={entries}
          projects={workspace?.projects ?? []}
          currency={statement.currency}
          billableOnly={false}
          onClose={() => setHours(false)}
          onAdd={(lines) =>
            statementApi.addLineItems(
              statement.id,
              lines.map((line) => ({
                description: line.description,
                quantity: line.hours,
                unit: "HOUR",
                unitPriceCash: line.rate,
                unitPricePwt: 0,
              })),
            )
          }
        />
      )}
    </Panel>
  );
}
