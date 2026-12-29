import { Plus, X } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { sameAddress } from "../../lib/address.js";
import { parseInvoiceDocFile, submitInvoice } from "../../lib/api.js";
import { useAuth } from "../../lib/auth.js";
import {
  CURRENCIES,
  INVOICE_STATUS,
  formatAmount,
  statusMeta,
} from "../../lib/billing.js";
import { useInvoices, useWorkspace } from "../../lib/hooks.js";
import { toast } from "../../lib/toast.js";
import { Field, StatusChip } from "../fields.js";
import { EmptyState, PageHeader } from "../ui.js";

interface DraftLine {
  id: number;
  description: string;
  quantity: string;
  price: string;
  tax: string;
}
const emptyLine = (id: number): DraftLine => ({
  id,
  description: "",
  quantity: "1",
  price: "",
  tax: "0",
});

/** A member bills the organisation for their own work. */
export function SubmitInvoice() {
  const { user } = useAuth();
  const { data: workspace } = useWorkspace();
  const { data: invoices } = useInvoices();
  const file = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);
  const [invoiceNo, setInvoiceNo] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState([emptyLine(0)]);
  const [busy, setBusy] = useState(false);

  if (!user || !workspace)
    return <EmptyState>Sign in to submit an invoice.</EmptyState>;

  const mine = invoices.filter(
    (i) =>
      sameAddress(i.wallet.address, user.address) ||
      i.issuerName?.toLowerCase() === user.name.toLowerCase(),
  );
  const total = lines.reduce(
    (sum, l) =>
      sum +
      (Number(l.price) || 0) *
        (Number(l.quantity) || 0) *
        (1 + (Number(l.tax) || 0) / 100),
    0,
  );
  const setLine = (id: number, patch: Partial<DraftLine>) =>
    setLines((all) => all.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const taken = invoices.some(
    (i) =>
      i.invoiceNo === invoiceNo.trim() &&
      i.issuerName?.toLowerCase() === user.name.toLowerCase(),
  );

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    void submitInvoice({
      invoiceNo: invoiceNo.trim(),
      currency,
      issuerName: user.name,
      issuerAddress: user.address,
      payerName: workspace.name,
      notes: notes.trim() || undefined,
      lines: lines.map((l) => ({
        description: l.description.trim(),
        quantity: Number(l.quantity),
        unitPriceTaxExcl: Number(l.price),
        taxPercent: Number(l.tax) || 0,
      })),
    })
      .then(() => {
        toast(
          `Invoice ${invoiceNo.trim()} is with ${workspace.name}.`,
          "success",
        );
        setInvoiceNo("");
        setNotes("");
        setLines([emptyLine(nextId.current++)]);
      })
      .finally(() => setBusy(false));
  };

  /** Fills the form, so the person sees what was read before it is sent. */
  const read = async (picked: File) => {
    try {
      const found = parseInvoiceDocFile(await picked.text());
      if (found.lines.length === 0) throw new Error("no lines");
      setInvoiceNo(found.invoiceNo);
      setCurrency(CURRENCIES.includes(found.currency) ? found.currency : "USD");
      setNotes(found.notes);
      setLines(
        found.lines.map((l) => ({
          id: nextId.current++,
          description: l.description,
          quantity: String(l.quantity),
          price: String(l.unitPriceTaxExcl),
          tax: String(l.taxPercent),
        })),
      );
      toast(`Read ${picked.name}. Check it, then submit.`, "success");
    } catch {
      toast(`${picked.name} isn’t an invoice this app can read.`, "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Submit an invoice"
        subtitle={`Bill ${workspace.name} for your work. It is paid to the wallet you signed in with.`}
        action={
          <>
            <button
              type="button"
              className="ops-btn-ghost"
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              Fill from a file
            </button>
            <input
              ref={file}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={(e) => {
                const picked = e.target.files?.[0];
                e.target.value = "";
                if (picked) void read(picked);
              }}
            />
          </>
        }
      />
      <form
        onSubmit={submit}
        className="ops-card flex flex-col gap-4 p-4 md:p-5!"
      >
        <div className="grid grid-cols-[minmax(0,14rem)_7rem] gap-3">
          <Field
            label="Invoice number"
            hint={taken && "You used this number before."}
          >
            <input
              required
              className="ops-input w-full"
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
        <div className="flex flex-col gap-3">
          {lines.map((line) => (
            <div
              key={line.id}
              className="grid grid-cols-[repeat(3,minmax(0,1fr))_2.25rem] items-end gap-2 md:grid-cols-[minmax(0,1fr)_5rem_7rem_5rem_2.25rem]!"
            >
              <div className="col-span-4 md:col-span-1!">
                <Field label="What for">
                  <input
                    required
                    className="ops-input w-full"
                    value={line.description}
                    onChange={(e) =>
                      setLine(line.id, { description: e.target.value })
                    }
                  />
                </Field>
              </div>
              <Field label="Quantity">
                <input
                  required
                  type="number"
                  min="0"
                  step="any"
                  className="ops-input w-full"
                  value={line.quantity}
                  onChange={(e) =>
                    setLine(line.id, { quantity: e.target.value })
                  }
                />
              </Field>
              <Field label="Price each">
                <input
                  required
                  type="number"
                  min="0"
                  step="any"
                  className="ops-input w-full"
                  value={line.price}
                  onChange={(e) => setLine(line.id, { price: e.target.value })}
                />
              </Field>
              <Field label="Tax %">
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="ops-input w-full"
                  value={line.tax}
                  onChange={(e) => setLine(line.id, { tax: e.target.value })}
                />
              </Field>
              {lines.length > 1 && (
                <button
                  type="button"
                  className="ops-icon-btn"
                  aria-label={`Remove ${line.description || "this line"}`}
                  onClick={() =>
                    setLines((all) => all.filter((l) => l.id !== line.id))
                  }
                >
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="ops-btn-ghost self-start"
            onClick={() =>
              setLines((all) => [...all, emptyLine(nextId.current++)])
            }
          >
            <Plus size={16} /> Add a line
          </button>
        </div>
        <Field label="Notes (optional)">
          <textarea
            className="ops-input min-h-16 resize-y"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
        <div className="flex items-center justify-between gap-3 border-t border-ops-ink-600 pt-4">
          <span>
            Total{" "}
            <strong className="text-base text-ops-mist-100 tabular-nums">
              {formatAmount(total, currency)}
            </strong>
          </span>
          <button
            type="submit"
            className="ops-btn-primary"
            disabled={busy || total <= 0}
          >
            {busy ? "Submitting…" : "Submit invoice"}
          </button>
        </div>
      </form>

      <h2 className="mt-8 mb-2 font-semibold text-ops-mist-100">
        Your invoices
      </h2>
      {mine.length === 0 ? (
        <EmptyState>What you submit shows up here, with its status.</EmptyState>
      ) : (
        <ul className="ops-card divide-y divide-ops-ink-600/60">
          {mine.map((i) => (
            <li
              key={i.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5"
            >
              <span className="min-w-0 flex-1 truncate font-medium text-ops-mist-100">
                {i.invoiceNo || "No number"}
              </span>
              <span className="tabular-nums">
                {formatAmount(i.totalPriceTaxIncl, i.currency)}
              </span>
              <StatusChip {...statusMeta(INVOICE_STATUS, i.status)} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
