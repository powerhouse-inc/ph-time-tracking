import type { PHDocument } from "document-model";
import { AccountTransactions } from "document-models/account-transactions";
import { Accounts } from "document-models/accounts";
import { BillingStatement } from "document-models/billing-statement";
import { Content } from "document-models/content";
import { ExpenseReport } from "document-models/expense-report";
import { Invoice } from "document-models/invoice";
import { LeadFunnel } from "document-models/lead-funnel";
import { ScopeOfWork } from "document-models/scope-of-work";
import { SnapshotReport } from "document-models/snapshot-report";
import { Survey } from "document-models/survey";
import { Timesheet } from "document-models/timesheet";
import { TimetrackingWorkspace } from "document-models/timetracking-workspace";
import { amountToNumber } from "./finance.js";
import type {
  AccountListDoc,
  AccountTransactionsDoc,
  BillingStatementDoc,
  ContentDoc,
  ExpenseReportDoc,
  InvoiceDoc,
  LeadFunnelDoc,
  ScopeOfWorkDoc,
  SnapshotReportDoc,
  SurveyDoc,
  TimesheetDoc,
  WorkspaceDoc,
} from "./types.js";

/**
 * The drive's documents as the views need them. Pure: the views read them from
 * the live copy, the calls in ./api from the drive as it is at that moment.
 */
type Docs = readonly PHDocument[];

/** A model's part this file needs: its type, and through `utils` its state. */
interface Model<D extends PHDocument> {
  documentModel: { global: { id: string } };
  utils: { isDocumentOfType: (document: unknown) => document is D };
}

function itemsOf<D extends PHDocument>(docs: Docs, model: Model<D>): D[] {
  const type = model.documentModel.global.id;
  return docs.filter((d) => d.header.documentType === type) as unknown as D[];
}

const head = (d: PHDocument) => ({ id: d.header.id, name: d.header.name });

export function readTimesheets(docs: Docs): TimesheetDoc[] {
  return itemsOf(docs, Timesheet).map((d) => {
    const g = d.state.global;
    return {
      ...head(d),
      ownerAddress: g.ownerAddress?.toLowerCase() ?? null,
      entries: g.entries.map((e) => ({ ...e, projectId: e.projectId ?? null })),
      running: g.running
        ? { ...g.running, projectId: g.running.projectId ?? null }
        : null,
    };
  });
}

export function readWorkspace(docs: Docs): WorkspaceDoc | null {
  const d = itemsOf(docs, TimetrackingWorkspace)[0];
  if (!d) return null;
  const g = d.state.global;
  const clientName = (id: string | null | undefined) =>
    g.clients.find((c) => c.id === id)?.name ?? null;
  return {
    id: d.header.id,
    name: g.name,
    members: g.members.map((m) => ({
      localId: m.id,
      address: m.address ?? null,
      did: m.did ?? null,
      name: m.name,
      avatarUrl: m.avatarUrl ?? null,
      role: m.role,
      status: m.status,
    })),
    clients: g.clients.map((c) => ({
      localId: c.id,
      name: c.name,
      status: c.status,
    })),
    projects: g.projects.map((p) => ({
      localId: p.id,
      name: p.name,
      clientId: p.clientId ?? null,
      clientName: clientName(p.clientId),
      color: p.color,
      billable: p.billable,
      hourlyRate: p.hourlyRate ?? null,
      sowProjectId: p.sowProjectId ?? null,
      status: p.status,
    })),
  };
}

export function readLeadFunnel(docs: Docs): LeadFunnelDoc | null {
  const d = itemsOf(docs, LeadFunnel)[0];
  if (!d) return null;
  const g = d.state.global;
  return {
    id: d.header.id,
    name: g.name,
    leads: g.leads as LeadFunnelDoc["leads"],
  };
}

/** A deliverable's progress in percent, whichever of the model's three ways it is kept. */
function percentOf(progress: unknown): number | null {
  if (!progress || typeof progress !== "object") return null;
  const p = progress as {
    total?: number;
    completed?: number;
    value?: number;
    done?: boolean | null;
  };
  if (typeof p.value === "number") return p.value;
  if (typeof p.total === "number")
    return p.total > 0 ? Math.round(((p.completed ?? 0) / p.total) * 100) : 0;
  return "done" in p ? (p.done ? 100 : 0) : null;
}

export function readScopesOfWork(docs: Docs): ScopeOfWorkDoc[] {
  return itemsOf(docs, ScopeOfWork).map((d) => {
    const g = d.state.global;
    return {
      ...head(d),
      title: g.title,
      description: g.description,
      status: g.status,
      contributorIds: g.contributors.map((c) => c.id),
      projects: g.projects.map((p) => ({
        id: p.id,
        code: p.code,
        title: p.title,
        deliverables: p.scope?.deliverables ?? [],
        budget: p.budget ?? null,
        currency: p.currency ?? null,
        budgetType: p.budgetType ?? null,
      })),
      deliverables: g.deliverables.map((dl) => ({
        id: dl.id,
        title: dl.title,
        code: dl.code,
        description: dl.description,
        owner: dl.owner || null,
        ownerName:
          g.contributors.find((c) => c.id === dl.owner)?.name ??
          (dl.owner || null),
        status: dl.status,
        budgetAnchor: dl.budgetAnchor ?? null,
        progressPercent: percentOf(dl.workProgress),
      })) as ScopeOfWorkDoc["deliverables"],
    };
  });
}

export function readInvoices(docs: Docs): InvoiceDoc[] {
  return itemsOf(docs, Invoice).map((d) => {
    const g = d.state.global;
    return {
      ...head(d),
      status: g.status,
      invoiceNo: g.invoiceNo,
      currency: g.currency,
      dateIssued: g.dateIssued ?? null,
      dateDue: g.dateDue ?? null,
      issuerName: g.issuer?.name ?? null,
      wallet: {
        address: g.issuer?.paymentRouting?.wallet?.address || null,
        chain: g.issuer?.paymentRouting?.wallet?.chainName || null,
      },
      payerName: g.payer?.name ?? null,
      lineItems: g.lineItems,
      payments: g.payments as InvoiceDoc["payments"],
      totalPriceTaxExcl: g.totalPriceTaxExcl,
      totalPriceTaxIncl: g.totalPriceTaxIncl,
      notes: g.notes ?? null,
    };
  });
}

export function readBillingStatements(docs: Docs): BillingStatementDoc[] {
  return itemsOf(docs, BillingStatement).map((d) => {
    const g = d.state.global;
    return {
      ...head(d),
      contributor: g.contributor ?? null,
      status: g.status,
      currency: g.currency,
      dateIssued: g.dateIssued ?? null,
      dateDue: g.dateDue ?? null,
      notes: g.notes ?? null,
      totalCash: g.totalCash,
      totalPowt: g.totalPowt,
      lineItems: g.lineItems,
    };
  });
}

/** Every account of every registry in the drive. */
export function readAccountLists(docs: Docs): AccountListDoc[] {
  return itemsOf(docs, Accounts).map((d) => ({
    ...head(d),
    accounts: d.state.global.accounts.map((a) => ({
      id: a.id,
      account: a.account,
      name: a.name,
      budgetPath: a.budgetPath ?? null,
      accountTransactionsId: a.accountTransactionsId ?? null,
      chain: a.chain ?? [],
      type: a.type,
      owners: a.owners ?? [],
      kycAmlStatus: a.KycAmlStatus ?? null,
    })),
  }));
}

export function readAccountTransactions(docs: Docs): AccountTransactionsDoc[] {
  return itemsOf(docs, AccountTransactions).map((d) => {
    const g = d.state.global;
    return {
      ...head(d),
      account: {
        id: g.account.id,
        account: g.account.account,
        name: g.account.name,
        type: g.account.type ?? null,
        chain: g.account.chain ?? [],
        owners: g.account.owners ?? [],
        kycAmlStatus: g.account.KycAmlStatus ?? null,
      },
      transactions: g.transactions.map((t) => ({
        id: t.id,
        counterParty: t.counterParty ?? null,
        amount: t.amount,
        datetime: t.datetime,
        txHash: t.details?.txHash ?? "",
        token: t.details?.token ?? null,
        blockNumber: t.details?.blockNumber ?? null,
        budget: t.budget ?? null,
        accountingPeriod: t.accountingPeriod,
        direction: t.direction,
      })),
    };
  });
}

export function readExpenseReports(docs: Docs): ExpenseReportDoc[] {
  return itemsOf(docs, ExpenseReport).map((d) => {
    const g = d.state.global;
    const sums = { budget: 0, actuals: 0, forecast: 0, payments: 0 };
    for (const t of g.wallets.flatMap((w) => w.totals ?? [])) {
      if (!t) continue;
      sums.budget += t.totalBudget ?? 0;
      sums.actuals += t.totalActuals ?? 0;
      sums.forecast += t.totalForecast ?? 0;
      sums.payments += t.totalPayments ?? 0;
    }
    return {
      ...head(d),
      status: g.status,
      periodStart: g.periodStart ?? null,
      periodEnd: g.periodEnd ?? null,
      walletCount: g.wallets.length,
      totalBudget: sums.budget,
      totalActuals: sums.actuals,
      totalForecast: sums.forecast,
      totalPayments: sums.payments,
    };
  });
}

export function readSnapshotReports(docs: Docs): SnapshotReportDoc[] {
  return itemsOf(docs, SnapshotReport).map((d) => {
    const g = d.state.global;
    let netInflow = 0;
    let netOutflow = 0;
    for (const t of g.snapshotAccounts.flatMap((a) => a.transactions)) {
      const amount = amountToNumber(t.amount);
      if (t.direction === "INFLOW") netInflow += amount;
      else netOutflow += amount;
    }
    return {
      ...head(d),
      reportName: g.reportName ?? null,
      periodStart: g.reportPeriodStart ?? null,
      periodEnd: g.reportPeriodEnd ?? null,
      accountCount: g.snapshotAccounts.length,
      netInflow,
      netOutflow,
    };
  });
}

export function readSurveys(docs: Docs): SurveyDoc[] {
  return itemsOf(docs, Survey).map(
    (d) => ({ ...head(d), ...d.state.global }) as SurveyDoc,
  );
}

export function readContentItems(docs: Docs): ContentDoc[] {
  return itemsOf(docs, Content).map(
    (d) => ({ ...head(d), ...d.state.global }) as ContentDoc,
  );
}
