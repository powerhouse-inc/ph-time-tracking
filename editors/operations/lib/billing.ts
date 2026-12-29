import type {
  BillingStatementStatus,
  InvoiceDoc,
  InvoiceStatus,
  RawEntry,
  WorkspaceProject,
} from "./types.js";

export const INVOICE_STATUS: {
  key: InvoiceStatus;
  label: string;
  color: string;
}[] = [
  { key: "DRAFT", label: "Draft", color: "#6b7280" },
  { key: "ISSUED", label: "Issued", color: "#3b82f6" },
  { key: "ACCEPTED", label: "Accepted", color: "#06b6d4" },
  { key: "REJECTED", label: "Rejected", color: "#ef4444" },
  { key: "CANCELLED", label: "Cancelled", color: "#6b7280" },
  { key: "PAYMENTSCHEDULED", label: "Payment scheduled", color: "#a855f7" },
  { key: "PAYMENTSENT", label: "Payment sent", color: "#e57cd8" },
  { key: "PAYMENTISSUE", label: "Payment issue", color: "#f97316" },
  { key: "PAYMENTRECEIVED", label: "Payment received", color: "#22c55e" },
  { key: "PAYMENTCLOSED", label: "Closed", color: "#22c55e" },
];

export const STATEMENT_STATUS: {
  key: BillingStatementStatus;
  label: string;
  color: string;
}[] = [
  { key: "DRAFT", label: "Draft", color: "#6b7280" },
  { key: "ISSUED", label: "Issued", color: "#3b82f6" },
  { key: "ACCEPTED", label: "Accepted", color: "#06b6d4" },
  { key: "REJECTED", label: "Rejected", color: "#ef4444" },
  { key: "PAID", label: "Paid", color: "#22c55e" },
];

export function statusMeta<
  T extends { key: string; color: string; label: string },
>(list: T[], key: string): { color: string; label: string } {
  return list.find((s) => s.key === key) ?? { color: "#6b7280", label: key };
}

export function formatAmount(value: number, currency = ""): string {
  const n = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
    value,
  );
  return currency ? `${n} ${currency}` : n;
}

export const CURRENCIES = ["USD", "EUR", "USDS", "USDC", "DAI"];

/** Sent and not paid yet. */
const OPEN: InvoiceStatus[] = [
  "ISSUED",
  "ACCEPTED",
  "PAYMENTSCHEDULED",
  "PAYMENTSENT",
  "PAYMENTISSUE",
];
const PAID: InvoiceStatus[] = ["PAYMENTRECEIVED", "PAYMENTCLOSED"];

export const isOpenInvoice = (invoice: InvoiceDoc) =>
  OPEN.includes(invoice.status);
export const isPaidInvoice = (invoice: InvoiceDoc) =>
  PAID.includes(invoice.status);

/** Past its due day and still unpaid; on the day itself it isn't late yet. */
export function isOverdue(invoice: InvoiceDoc, today = new Date()): boolean {
  if (!isOpenInvoice(invoice) || !invoice.dateDue) return false;
  const two = (n: number) => String(n).padStart(2, "0");
  const day = `${today.getFullYear()}-${two(today.getMonth() + 1)}-${two(today.getDate())}`;
  return invoice.dateDue.slice(0, 10) < day;
}

/** An invoice's content is fixed once it was sent, unless it came back. */
export const isEditableInvoice = (invoice: InvoiceDoc) =>
  invoice.status === "DRAFT" || invoice.status === "REJECTED";

/** The stablecoins that stand for a dollar count as one. */
const DOLLARS = new Set(["USD", "USDS", "USDC", "DAI"]);
export const isInDollars = (currency: string) =>
  !currency || DOLLARS.has(currency.toUpperCase());

/** Totals as "1,200 USD · 300 EUR": amounts of different currencies are never added up. */
export function formatTotals(
  invoices: readonly { totalPriceTaxIncl: number; currency: string }[],
): string {
  const totals = new Map<string, number>();
  for (const { totalPriceTaxIncl, currency } of invoices) {
    const key = currency || "USD";
    totals.set(key, (totals.get(key) ?? 0) + totalPriceTaxIncl);
  }
  if (totals.size === 0) return formatAmount(0, "USD");
  return [...totals]
    .sort((a, b) => b[1] - a[1])
    .map(([currency, total]) => formatAmount(total, currency))
    .join(" · ");
}

export interface TrackedLine {
  description: string;
  hours: number;
  rate: number;
}

/** Logged hours as lines to bill, one per project, for the projects given. */
export function trackedLines(
  entries: readonly RawEntry[],
  projects: readonly WorkspaceProject[],
): TrackedLine[] {
  const hours = new Map<string, number>();
  for (const { projectId, start, end } of entries) {
    if (!projectId) continue;
    const time = (Date.parse(end) - Date.parse(start)) / 3_600_000;
    if (time > 0) hours.set(projectId, (hours.get(projectId) ?? 0) + time);
  }
  return projects.flatMap((project) => {
    const time = Math.round((hours.get(project.localId) ?? 0) * 100) / 100;
    return time > 0
      ? [
          {
            description: project.name,
            hours: time,
            rate: project.hourlyRate ?? 0,
          },
        ]
      : [];
  });
}
