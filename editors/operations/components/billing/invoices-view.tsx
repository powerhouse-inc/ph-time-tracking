import { useSetSelectedNode } from "@powerhousedao/reactor-browser";
import { ExternalLink, Plus, X } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { createInvoice, createStatementOf, invoiceApi } from "../../lib/api.js";
import {
  CURRENCIES,
  INVOICE_STATUS,
  formatAmount,
  formatTotals,
  isEditableInvoice,
  isOpenInvoice,
  isOverdue,
  isPaidInvoice,
  statusMeta,
} from "../../lib/billing.js";
import { dateInputValue, fmtDate, plural } from "../../lib/format.js";
import { useInvoices, useTimesheets, useWorkspace } from "../../lib/hooks.js";
import type { InvoiceDoc, InvoiceStatus } from "../../lib/types.js";
import { useRouter } from "../../nav.js";
import { Field, SavedField, StatusChip } from "../fields.js";
import { Modal } from "../modal.js";
import { Panel } from "../panel.js";
import { EmptyState, PageHeader } from "../ui.js";
import { TrackedHours } from "./tracked-hours.js";

const COLUMNS =
  "grid w-full min-w-[44rem] grid-cols-[8rem_minmax(8rem,1fr)_minmax(8rem,1fr)_8rem_9rem] items-center gap-3 px-4";

export function InvoicesView() {
  const { data: invoices } = useInvoices();
  const [openId, setOpenId] = useState<string>();
  const [adding, setAdding] = useState(false);
  const open = invoices.find((i) => i.id === openId);
  const unpaid = invoices.filter(isOpenInvoice);

  return (
    <>
      <PageHeader
        title="Invoices"
        subtitle={`${plural(invoices.length, "invoice")} · ${formatTotals(unpaid)} sent and not paid yet`}
        action={
          <button
            type="button"
            className="ops-btn-primary"
            onClick={() => setAdding(true)}
          >
            <Plus size={16} /> New invoice
          </button>
        }
      />
      {adding && (
        <CreateInvoice
          onClose={() => setAdding(false)}
          onCreated={(id) => {
            setAdding(false);
            setOpenId(id);
          }}
        />
      )}
      {invoices.length === 0 ? (
        <EmptyState>
          No invoices yet. New ones, and those members submit, show up here.
        </EmptyState>
      ) : (
        <div className="ops-card overflow-x-auto">
          <div
            className={`${COLUMNS} border-b border-ops-ink-600 py-2 text-xs text-ops-mist-300`}
          >
            <span>Number</span>
            <span>From</span>
            <span>To</span>
            <span className="text-right">Total</span>
            <span>Status</span>
          </div>
          {invoices.map((invoice) => (
            <button
              key={invoice.id}
              type="button"
              onClick={() => setOpenId(invoice.id)}
              className={`${COLUMNS} border-b border-ops-ink-600/50 py-2.5 text-left last:border-0! hover:bg-ops-ink-700/50!`}
            >
              <span className="truncate font-medium text-ops-mist-100">
                {invoice.invoiceNo || "No number"}
              </span>
              <span className="truncate">{invoice.issuerName || "–"}</span>
              <span className="truncate">{invoice.payerName || "–"}</span>
              <span className="text-right text-ops-mist-100 tabular-nums">
                {formatAmount(invoice.totalPriceTaxIncl, invoice.currency)}
              </span>
              <span className="flex flex-col items-start gap-1">
                <StatusChip {...statusMeta(INVOICE_STATUS, invoice.status)} />
                {isOverdue(invoice) && (
                  <span className="text-xs font-semibold text-ops-bad">
                    Due {fmtDate(invoice.dateDue)}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
      {open && (
        <InvoiceDetail
          key={open.id}
          invoice={open}
          onClose={() => setOpenId(undefined)}
        />
      )}
    </>
  );
}

function CreateInvoice({
  onCreated,
  onClose,
}: {
  onCreated: (id: string) => void;
  onClose: () => void;
}) {
  const { data: workspace } = useWorkspace();
  const [invoiceNo, setInvoiceNo] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [issuerName, setIssuerName] = useState(workspace?.name ?? "");
  const [payerName, setPayerName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    void createInvoice({
      invoiceNo: invoiceNo.trim(),
      currency,
      issuerName: issuerName.trim(),
      payerName: payerName.trim(),
    })
      .then(onCreated)
      .finally(() => setBusy(false));
  };

  return (
    <Modal title="New invoice" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field label="Number">
            <input
              autoFocus
              required
              className="ops-input"
              value={invoiceNo}
              onChange={(e) => setInvoiceNo(e.target.value)}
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
        <Field label="From">
          <input
            required
            className="ops-input"
            value={issuerName}
            onChange={(e) => setIssuerName(e.target.value)}
          />
        </Field>
        <Field
          label="To"
          hint="Pick a client, and you can add their logged hours."
        >
          <input
            required
            className="ops-input"
            list="ops-invoice-clients"
            value={payerName}
            onChange={(e) => setPayerName(e.target.value)}
          />
        </Field>
        <datalist id="ops-invoice-clients">
          {workspace?.clients.map((c) => (
            <option key={c.localId} value={c.name} />
          ))}
        </datalist>
        <div className="flex justify-end gap-2">
          <button type="button" className="ops-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ops-btn-primary" disabled={busy}>
            Create invoice
          </button>
        </div>
      </form>
    </Modal>
  );
}

function InvoiceDetail({
  invoice,
  onClose,
}: {
  invoice: InvoiceDoc;
  onClose: () => void;
}) {
  const { data: workspace } = useWorkspace();
  const { data: timesheets } = useTimesheets();
  const openDocument = useSetSelectedNode();
  const router = useRouter();
  const [hours, setHours] = useState(false);
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const editable = isEditableInvoice(invoice);
  const hasWallet = !!invoice.wallet.address && !!invoice.wallet.chain;
  const client = workspace?.clients.find(
    (c) => c.name.toLowerCase() === (invoice.payerName ?? "").toLowerCase(),
  );
  const edit = (patch: Parameters<typeof invoiceApi.editInvoice>[1]) =>
    invoiceApi.editInvoice(invoice.id, patch);

  return (
    <Panel
      title={`Invoice ${invoice.invoiceNo || "without a number"}`}
      subtitle={`${invoice.issuerName || "–"} to ${invoice.payerName || "–"}`}
      onClose={onClose}
    >
      <Field
        label="Status"
        hint={
          invoice.status === "DRAFT" && !hasWallet
            ? "To send it, fill in where it is paid to, below."
            : !editable &&
              "It was sent, so its content is fixed. Set it back to Rejected to correct it."
        }
      >
        <select
          className="ops-input"
          value={invoice.status}
          onChange={(e) =>
            void invoiceApi.setStatus(
              invoice.id,
              e.target.value as InvoiceStatus,
            )
          }
        >
          {INVOICE_STATUS.map((s) => (
            <option
              key={s.key}
              value={s.key}
              disabled={
                invoice.status === "DRAFT" &&
                !hasWallet &&
                s.key !== "DRAFT" &&
                s.key !== "CANCELLED"
              }
            >
              {s.label}
            </option>
          ))}
        </select>
      </Field>

      <section>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="ops-label">Lines</h3>
          <span className="font-semibold text-ops-mist-100 tabular-nums">
            {formatAmount(invoice.totalPriceTaxIncl, invoice.currency)}
          </span>
        </div>
        <Lines
          lines={invoice.lineItems.map((line) => ({
            id: line.id,
            description: line.description,
            detail: `${line.quantity} × ${formatAmount(line.unitPriceTaxExcl)}${
              line.taxPercent ? ` + ${line.taxPercent}% tax` : ""
            }`,
            total: formatAmount(line.totalPriceTaxIncl),
          }))}
          onDelete={
            editable
              ? (id) => invoiceApi.deleteLineItem(invoice.id, id)
              : undefined
          }
        />
        {editable && (
          <>
            <AddInvoiceLine
              onAdd={(line) =>
                invoiceApi.addLineItems(invoice.id, invoice.currency, [line])
              }
            />
            {client && (
              <button
                type="button"
                className="ops-link mt-3"
                onClick={() => setHours(true)}
              >
                Add {client.name}’s logged hours
              </button>
            )}
          </>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <SavedField
          label="Number"
          value={invoice.invoiceNo}
          disabled={!editable}
          required
          onSave={(invoiceNo) => edit({ invoiceNo })}
        />
        <Field label="Currency">
          <select
            className="ops-input"
            value={invoice.currency}
            disabled={!editable}
            onChange={(e) => void edit({ currency: e.target.value })}
          >
            {!CURRENCIES.includes(invoice.currency) && (
              <option value={invoice.currency}>
                {invoice.currency || "None"}
              </option>
            )}
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <SavedField
          label="Issued on"
          type="date"
          value={dateInputValue(invoice.dateIssued)}
          disabled={!editable}
          onSave={(dateIssued) => edit({ dateIssued })}
        />
        <SavedField
          label="Due on"
          type="date"
          value={dateInputValue(invoice.dateDue)}
          disabled={!editable}
          onSave={(dateDue) => edit({ dateDue })}
        />
        <div className="col-span-2">
          <SavedField
            label="Paid to (wallet address)"
            value={invoice.wallet.address ?? ""}
            disabled={!editable}
            placeholder="0x…"
            onSave={(address) =>
              invoiceApi.setWallet(
                invoice.id,
                address,
                invoice.wallet.chain ?? "ethereum",
              )
            }
          />
        </div>
      </div>
      <SavedField
        label="Notes"
        multiline
        value={invoice.notes ?? ""}
        disabled={!editable}
        onSave={(notes) => edit({ notes })}
      />

      {invoice.status !== "DRAFT" && (
        <section>
          <h3 className="ops-label mb-2">Payments</h3>
          {invoice.payments.map((p) => (
            <div key={p.id} className="flex justify-between gap-3 py-1">
              <span className="min-w-0 truncate">
                {p.confirmed ? "Received" : "Not confirmed"}
                {p.txnRef ? ` · ${p.txnRef}` : ""}
              </span>
              <span className="whitespace-nowrap text-ops-mist-300">
                {fmtDate(p.paymentDate)}
              </span>
            </div>
          ))}
          {isOpenInvoice(invoice) && (
            <form
              className="mt-1 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setBusy(true);
                void invoiceApi
                  .recordPayment(invoice.id, reference.trim())
                  .then(() => setReference(""))
                  .finally(() => setBusy(false));
              }}
            >
              <input
                className="ops-input min-w-0 flex-1"
                aria-label="Reference of the payment"
                placeholder="Reference (optional)"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
              <button type="submit" className="ops-btn-ghost" disabled={busy}>
                Record payment
              </button>
            </form>
          )}
        </section>
      )}

      {(isOpenInvoice(invoice) || isPaidInvoice(invoice)) && (
        <button
          type="button"
          className="ops-btn-ghost self-start"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void createStatementOf(invoice)
              .then(() => router.push("/statements"))
              .finally(() => setBusy(false));
          }}
        >
          Make a billing statement of it
        </button>
      )}
      <button
        type="button"
        className="ops-link flex items-center gap-1.5 self-start"
        onClick={() => {
          onClose();
          openDocument(invoice.id);
        }}
      >
        <ExternalLink size={14} /> Open the full invoice
      </button>
      {hours && client && (
        <TrackedHours
          entries={timesheets.flatMap((sheet) => sheet.entries)}
          projects={(workspace?.projects ?? []).filter(
            (p) => p.clientId === client.localId,
          )}
          currency={invoice.currency}
          billableOnly
          onClose={() => setHours(false)}
          onAdd={(lines) =>
            invoiceApi.addLineItems(
              invoice.id,
              invoice.currency,
              lines.map((line) => ({
                description: line.description,
                quantity: line.hours,
                unitPriceTaxExcl: line.rate,
                taxPercent: 0,
              })),
            )
          }
        />
      )}
    </Panel>
  );
}

/** The lines of a bill. */
export function Lines({
  lines,
  onDelete,
}: {
  lines: { id: string; description: string; detail: string; total: string }[];
  /** Undefined when the bill can't be changed any more. */
  onDelete?: (id: string) => Promise<unknown>;
}) {
  if (lines.length === 0)
    return <p className="text-ops-mist-300">No lines yet.</p>;
  return (
    <ul className="flex flex-col divide-y divide-ops-ink-600 rounded-lg border border-ops-ink-600">
      {lines.map((line) => (
        <li key={line.id} className="flex items-center gap-2 py-1.5 pr-1 pl-3">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-ops-mist-100">
              {line.description}
            </span>
            <span className="block text-xs text-ops-mist-300 tabular-nums">
              {line.detail}
            </span>
          </span>
          <span className="text-right text-ops-mist-100 tabular-nums">
            {line.total}
          </span>
          {onDelete ? (
            <button
              type="button"
              className="ops-icon-btn"
              aria-label={`Remove ${line.description}`}
              onClick={() => void onDelete(line.id)}
            >
              <X size={16} />
            </button>
          ) : (
            <span className="w-2" />
          )}
        </li>
      ))}
    </ul>
  );
}

function AddInvoiceLine({
  onAdd,
}: {
  onAdd: (line: {
    description: string;
    quantity: number;
    unitPriceTaxExcl: number;
    taxPercent: number;
  }) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-3 grid grid-cols-3 items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const numberOf = (name: string) => Number(data.get(name)) || 0;
        setBusy(true);
        void onAdd({
          description: String(data.get("description")).trim(),
          quantity: numberOf("quantity"),
          unitPriceTaxExcl: numberOf("price"),
          taxPercent: numberOf("tax"),
        })
          .then(() => form.reset())
          .finally(() => setBusy(false));
      }}
    >
      <input
        required
        name="description"
        className="ops-input col-span-3"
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
      <Field label="Price each">
        <input
          required
          name="price"
          type="number"
          min="0"
          step="any"
          className="ops-input w-full"
        />
      </Field>
      <Field label="Tax %">
        <input
          name="tax"
          type="number"
          min="0"
          step="any"
          defaultValue="0"
          className="ops-input w-full"
        />
      </Field>
      <button
        type="submit"
        className="ops-btn-ghost col-span-3 justify-self-start"
        disabled={busy}
      >
        Add line
      </button>
    </form>
  );
}
