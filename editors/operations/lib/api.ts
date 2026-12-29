import type { Action } from "document-model";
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
import { connection } from "../data/connection.js";
import { sameAddress } from "./address.js";
import { isPaidInvoice } from "./billing.js";
import { readLeadFunnel, readTimesheets, readWorkspace } from "./read.js";
import type {
  BillingStatementStatus,
  BillingUnit,
  ContentChannel,
  ContentFormat,
  ContentStage,
  DeliverableStatus,
  EntityStatus,
  InvoiceDoc,
  InvoiceStatus,
  LeadPriority,
  LeadSource,
  LeadStage,
  Role,
  ScopeOfWorkDoc,
  SowStatus,
  SurveyDoc,
  SurveyKind,
  SurveyQuestion,
} from "./types.js";

/**
 * A change the drive did not take. A caller that doesn't catch it leaves it to
 * the app's shell, which shows its message.
 */
export class ChangeRefused extends Error {}

async function ask<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    throw new ChangeRefused(message, { cause });
  }
}

const documents = () => ask(() => connection().documents());

/** Applies actions to a document, in one request; throws when one is refused. */
const write = (id: string, ...actions: Action[]) =>
  ask(() => connection().write(id, actions));

/** Creates a document of a model in the drive; returns its id. */
const create = (
  name: string,
  model: { documentModel: { global: { id: string } } },
) => ask(() => connection().create(name, model.documentModel.global.id));

const making = new Map<string, Promise<string>>();
/** Two callers at the same moment wait for one document instead of making two. */
function once(key: string, make: () => Promise<string>): Promise<string> {
  let made = making.get(key);
  if (!made) {
    made = make().finally(() => making.delete(key));
    making.set(key, made);
  }
  return made;
}

const randomId = () => globalThis.crypto.randomUUID();
const now = () => new Date().toISOString();

/* ---- workspace document bootstrap ---- */

export function setUpWorkspace(
  name: string,
  admin: { name: string; address: string },
): Promise<string> {
  const { addMember, setWorkspaceName, updateMember } =
    TimetrackingWorkspace.actions;
  return once("workspace", async () => {
    const existing = readWorkspace(await documents());
    if (existing) return existing.id;
    const id = await create(name, TimetrackingWorkspace);
    const me = randomId();
    await write(
      id,
      setWorkspaceName({ name }),
      addMember({ id: me, role: "ADMIN", ...admin }),
      updateMember({ id: me, status: "ACTIVE" }),
    );
    return id;
  });
}

/**
 * The person's own timesheet, made when they first need it. The drive is asked
 * as it is now: a view may still show it without a sheet made in another tab.
 */
export function ensureTimesheet(
  address: string,
  displayName: string,
): Promise<string> {
  return once(`timesheet ${address}`, async () => {
    const mine = readTimesheets(await documents()).find((s) =>
      sameAddress(s.ownerAddress, address),
    );
    if (mine) return mine.id;
    const id = await create(`Timesheet — ${displayName}`, Timesheet);
    await write(id, Timesheet.actions.setOwner({ ownerAddress: address }));
    return id;
  });
}

/* ---- timer + entries ---- */

export const timesheetApi = {
  startTimer: (
    docId: string,
    input: { description: string; projectId: string | null; billable: boolean },
  ) =>
    write(
      docId,
      Timesheet.actions.startTimer({
        id: randomId(),
        start: now(),
        tags: [],
        ...input,
      }),
    ),
  stopTimer: (docId: string) =>
    write(docId, Timesheet.actions.stopTimer({ end: now() })),
  discardTimer: (docId: string) =>
    write(docId, Timesheet.actions.discardTimer({ _: true })),
  addEntry: (
    docId: string,
    input: {
      description: string;
      projectId: string | null;
      start: string;
      end: string;
      billable: boolean;
    },
  ) =>
    write(
      docId,
      Timesheet.actions.addEntry({ id: randomId(), tags: [], ...input }),
    ),
  updateEntry: (
    docId: string,
    id: string,
    patch: {
      description?: string;
      projectId?: string | null;
      billable?: boolean;
      start?: string;
      end?: string;
    },
  ) => write(docId, Timesheet.actions.updateEntry({ id, ...patch })),
  deleteEntry: (docId: string, id: string) =>
    write(docId, Timesheet.actions.deleteEntry({ id })),
};

/* ---- projects / clients / members ---- */

export const workspaceApi = {
  addProject: (
    docId: string,
    input: {
      name: string;
      clientId: string | null;
      color: string;
      billable: boolean;
    },
  ) =>
    write(
      docId,
      TimetrackingWorkspace.actions.addProject({ id: randomId(), ...input }),
    ),
  updateProject: (
    docId: string,
    id: string,
    patch: {
      name?: string;
      clientId?: string | null;
      color?: string;
      billable?: boolean;
      hourlyRate?: number | null;
      sowProjectId?: string | null;
      status?: EntityStatus;
    },
  ) =>
    write(docId, TimetrackingWorkspace.actions.updateProject({ id, ...patch })),
  addClient: (docId: string, name: string) =>
    write(
      docId,
      TimetrackingWorkspace.actions.addClient({ id: randomId(), name }),
    ),
  updateClient: (
    docId: string,
    id: string,
    patch: { name?: string; status?: EntityStatus },
  ) =>
    write(docId, TimetrackingWorkspace.actions.updateClient({ id, ...patch })),
  /** Adds a member who can start at once: nothing sends or accepts an invitation. */
  addMember: (
    docId: string,
    input: { name: string; address: string | null; role: Role },
  ) => {
    const id = randomId();
    return write(
      docId,
      TimetrackingWorkspace.actions.addMember({ id, ...input }),
      TimetrackingWorkspace.actions.updateMember({ id, status: "ACTIVE" }),
    );
  },
  updateMember: (
    docId: string,
    id: string,
    patch: {
      name?: string;
      address?: string | null;
      status?: "ACTIVE" | "ARCHIVED";
    },
  ) =>
    write(docId, TimetrackingWorkspace.actions.updateMember({ id, ...patch })),
  setMemberRole: (docId: string, id: string, role: Role) =>
    write(docId, TimetrackingWorkspace.actions.setMemberRole({ id, role })),
};

/* ================================ sales ================================= */

export function ensureLeadFunnel(name: string): Promise<string> {
  return once("lead funnel", async () => {
    const existing = readLeadFunnel(await documents());
    if (existing) return existing.id;
    const id = await create(name, LeadFunnel);
    await write(id, LeadFunnel.actions.setFunnelName({ name }));
    return id;
  });
}

export interface NewLeadInput {
  name: string;
  company: string | null;
  clientId: string | null;
  email: string | null;
  phone: string | null;
  source: LeadSource;
  priority: LeadPriority;
  estimatedValue: number | null;
  owner: string | null;
  notes: string | null;
}

export const leadApi = {
  addLead: (docId: string, input: NewLeadInput) =>
    write(
      docId,
      LeadFunnel.actions.addLead({
        id: randomId(),
        createdAt: now(),
        ...input,
      }),
    ),
  updateLead: (
    docId: string,
    id: string,
    patch: Partial<Omit<NewLeadInput, never>> & { score?: number },
  ) =>
    write(
      docId,
      LeadFunnel.actions.updateLead({
        id,
        updatedAt: now(),
        ...patch,
      }),
    ),
  moveLead: (docId: string, id: string, stage: LeadStage) =>
    write(
      docId,
      LeadFunnel.actions.moveLead({
        id,
        stage,
        updatedAt: now(),
      }),
    ),
  deleteLead: (docId: string, id: string) =>
    write(docId, LeadFunnel.actions.deleteLead({ id })),
  addActivity: (
    docId: string,
    leadId: string,
    input: { type: "CALL" | "EMAIL" | "MEETING" | "NOTE"; note: string | null },
  ) =>
    write(
      docId,
      LeadFunnel.actions.addActivity({
        leadId,
        id: randomId(),
        timestamp: now(),
        ...input,
      }),
    ),
};

/**
 * Lifecycle: turn a won lead into billable work — ensure a workspace client
 * exists, then create a workspace project linked to it (so time can be tracked
 * against it). Returns the ids so the caller can link the lead back.
 */
export async function convertLeadToProject(
  wsId: string,
  input: {
    clientId: string | null;
    clientName: string | null;
    projectName: string;
  },
): Promise<{ clientId: string | null; projectId: string }> {
  const { addClient, addProject } = TimetrackingWorkspace.actions;
  const isNew = !input.clientId && !!input.clientName;
  const clientId = isNew ? randomId() : input.clientId || null;
  const projectId = randomId();
  const project = addProject({
    id: projectId,
    name: input.projectName,
    clientId,
    color: "#e57cd8",
    billable: true,
  });
  await (isNew && clientId
    ? write(
        wsId,
        addClient({ id: clientId, name: input.clientName ?? "" }),
        project,
      )
    : write(wsId, project));
  return { clientId, projectId };
}

/* ============================== delivery =============================== */

export async function createScopeOfWork(title: string): Promise<string> {
  const id = await create(title, ScopeOfWork);
  await write(id, ScopeOfWork.actions.editScopeOfWork({ title }));
  return id;
}

export const sowApi = {
  editScopeOfWork: (
    docId: string,
    patch: { title?: string; description?: string; status?: SowStatus },
  ) => write(docId, ScopeOfWork.actions.editScopeOfWork(patch)),
  addProject: (docId: string, input: { code: string; title: string }) =>
    write(docId, ScopeOfWork.actions.addProject({ id: randomId(), ...input })),
  /** Adds a deliverable, paid for by a project when one is given. */
  addDeliverable: (
    docId: string,
    { projectId, title }: { projectId: string | null; title: string },
  ) => {
    const { addDeliverable, addProjectDeliverable, editDeliverable } =
      ScopeOfWork.actions;
    const id = randomId();
    return projectId
      ? write(
          docId,
          addProjectDeliverable({ projectId, deliverableId: id, title }),
          editDeliverable({ id, status: "TODO" }),
        )
      : write(docId, addDeliverable({ id, title, status: "TODO" }));
  },
  editDeliverable: (
    docId: string,
    id: string,
    patch: { title?: string; status?: DeliverableStatus },
  ) => write(docId, ScopeOfWork.actions.editDeliverable({ id, ...patch })),
  /** Gives a deliverable to a member, who becomes a contributor of the scope if they aren't one. */
  assign: (
    sow: Pick<ScopeOfWorkDoc, "id" | "contributorIds">,
    deliverableId: string,
    member: { id: string; name: string } | null,
  ) => {
    const { addAgent, editDeliverable } = ScopeOfWork.actions;
    const own = editDeliverable({ id: deliverableId, owner: member?.id ?? "" });
    return member && !sow.contributorIds.includes(member.id)
      ? write(sow.id, addAgent(member), own)
      : write(sow.id, own);
  },
  setDeliverableProgress: (docId: string, id: string, percentage: number) =>
    write(
      docId,
      ScopeOfWork.actions.setDeliverableProgress({
        id,
        workProgress: { percentage },
      }),
    ),
  setBudgetedHours: (docId: string, deliverableId: string, quantity: number) =>
    write(
      docId,
      ScopeOfWork.actions.setDeliverableBudgetAnchorProject({
        deliverableId,
        unit: "Hours",
        quantity,
      }),
    ),
};

/* ============================== billing =============================== */

export interface NewInvoiceLine {
  description: string;
  quantity: number;
  unitPriceTaxExcl: number;
  taxPercent: number;
}

const invoiceLine = (line: NewInvoiceLine, currency: string) => {
  const unitPriceTaxIncl = line.unitPriceTaxExcl * (1 + line.taxPercent / 100);
  return Invoice.actions.addLineItem({
    id: randomId(),
    description: line.description,
    taxPercent: line.taxPercent,
    quantity: line.quantity,
    currency,
    unitPriceTaxExcl: line.unitPriceTaxExcl,
    unitPriceTaxIncl,
    totalPriceTaxExcl: line.unitPriceTaxExcl * line.quantity,
    totalPriceTaxIncl: unitPriceTaxIncl * line.quantity,
  });
};

export async function createInvoice(input: {
  invoiceNo: string;
  currency: string;
  issuerName: string;
  payerName: string;
}): Promise<string> {
  const id = await create(input.invoiceNo || "Invoice", Invoice);
  await write(
    id,
    Invoice.actions.editInvoice({
      invoiceNo: input.invoiceNo,
      currency: input.currency,
    }),
    Invoice.actions.editIssuer({ name: input.issuerName }),
    Invoice.actions.editPayer({ name: input.payerName }),
  );
  return id;
}

export const invoiceApi = {
  editInvoice: (
    docId: string,
    patch: {
      invoiceNo?: string;
      currency?: string;
      dateIssued?: string;
      dateDue?: string;
      notes?: string;
    },
  ) => write(docId, Invoice.actions.editInvoice(patch)),
  editParty: (docId: string, side: "issuer" | "payer", name: string) =>
    write(
      docId,
      (side === "issuer"
        ? Invoice.actions.editIssuer
        : Invoice.actions.editPayer)({ name }),
    ),
  setStatus: (docId: string, status: InvoiceStatus) =>
    write(docId, Invoice.actions.editStatus({ status })),
  /** Where the issuer is paid: an invoice needs it before it leaves DRAFT. */
  setWallet: (docId: string, address: string, chainName: string) =>
    write(
      docId,
      Invoice.actions.editIssuerWallet({ address, chainName, chainId: "" }),
    ),
  addLineItems: (docId: string, currency: string, lines: NewInvoiceLine[]) =>
    write(docId, ...lines.map((line) => invoiceLine(line, currency))),
  deleteLineItem: (docId: string, id: string) =>
    write(docId, Invoice.actions.deleteLineItem({ id })),
  /** Record a confirmed payment and mark the invoice received. */
  recordPayment: (docId: string, txnRef: string) =>
    write(
      docId,
      Invoice.actions.addPayment({
        id: randomId(),
        paymentDate: now(),
        txnRef: txnRef || null,
        confirmed: true,
      }),
      Invoice.actions.editStatus({ status: "PAYMENTRECEIVED" }),
    ),
};

export interface NewStatementLine {
  description: string;
  quantity: number;
  unit: BillingUnit;
  unitPriceCash: number;
  unitPricePwt: number;
}

const statementLine = (line: NewStatementLine) =>
  BillingStatement.actions.addLineItem({
    id: randomId(),
    ...line,
    totalPriceCash: line.unitPriceCash * line.quantity,
    totalPricePwt: line.unitPricePwt * line.quantity,
  });

export async function createBillingStatement(input: {
  contributor: string;
  currency: string;
  lines?: NewStatementLine[];
  status?: BillingStatementStatus;
}): Promise<string> {
  const { editContributor, editBillingStatement, editStatus } =
    BillingStatement.actions;
  const id = await create(
    input.contributor || "Billing Statement",
    BillingStatement,
  );
  await write(
    id,
    editContributor({ contributor: input.contributor }),
    editBillingStatement({ currency: input.currency }),
    ...(input.lines ?? []).map(statementLine),
    ...(input.status ? [editStatus({ status: input.status })] : []),
  );
  return id;
}

export const statementApi = {
  setStatus: (docId: string, status: BillingStatementStatus) =>
    write(docId, BillingStatement.actions.editStatus({ status })),
  editStatement: (
    docId: string,
    patch: { currency?: string; notes?: string },
  ) => write(docId, BillingStatement.actions.editBillingStatement(patch)),
  addLineItems: (docId: string, lines: NewStatementLine[]) =>
    write(docId, ...lines.map(statementLine)),
  deleteLineItem: (docId: string, id: string) =>
    write(docId, BillingStatement.actions.deleteLineItem({ id })),
};

/* ===================== contributor invoice workflow ==================== */

/**
 * A worker submits an invoice to the org: issuer = the member, payer = the
 * workspace. It is issued at once, to be paid to the member's own wallet.
 */
export async function submitInvoice(input: {
  invoiceNo: string;
  currency: string;
  issuerName: string;
  issuerAddress: string;
  payerName: string;
  notes?: string;
  lines: NewInvoiceLine[];
}): Promise<string> {
  const { editInvoice, editIssuer, editIssuerWallet, editPayer, editStatus } =
    Invoice.actions;
  const id = await create(input.invoiceNo || "Invoice", Invoice);
  await write(
    id,
    editInvoice({
      invoiceNo: input.invoiceNo,
      currency: input.currency,
      dateIssued: now(),
      ...(input.notes ? { notes: input.notes } : {}),
    }),
    editIssuer({ name: input.issuerName }),
    editIssuerWallet({
      address: input.issuerAddress,
      chainName: "ethereum",
      chainId: "1",
    }),
    editPayer({ name: input.payerName }),
    ...input.lines.map((line) => invoiceLine(line, input.currency)),
    editStatus({ status: "ISSUED" }),
  );
  return id;
}

interface ImportedInvoice {
  invoiceNo: string;
  currency: string;
  issuerName: string;
  payerName: string;
  notes: string;
  lines: NewInvoiceLine[];
}

/**
 * Best-effort parse of an exported Powerhouse invoice document (JSON) into the
 * fields we need to re-create it. Tolerates the common export shapes
 * (getDocument output, a bare state, or state.global).
 */
export function parseInvoiceDocFile(file: string): ImportedInvoice {
  const parsed = JSON.parse(file) as Record<string, unknown>;
  const g = ((parsed.state as { global?: unknown })?.global ??
    (parsed as { global?: unknown }).global ??
    parsed) as Record<string, unknown>;
  const li = Array.isArray(g.lineItems)
    ? (g.lineItems as Record<string, unknown>[])
    : [];
  const text = (value: unknown, otherwise = "") =>
    typeof value === "string" || typeof value === "number"
      ? String(value)
      : otherwise;
  const name = (v: unknown) =>
    v && typeof v === "object" ? text((v as { name?: unknown }).name) : "";
  return {
    invoiceNo: text(g.invoiceNo),
    currency: text(g.currency, "USD"),
    issuerName: name(g.issuer),
    payerName: name(g.payer),
    notes: typeof g.notes === "string" ? g.notes : "",
    lines: li.map((l) => ({
      description: text(l.description, "Line item"),
      quantity: Number(l.quantity ?? 1),
      unitPriceTaxExcl: Number(l.unitPriceTaxExcl ?? l.unitPriceTaxIncl ?? 0),
      taxPercent: Number(l.taxPercent ?? 0),
    })),
  };
}

/**
 * Finance marks a submitted invoice paid, producing the billing-statement
 * record of that payment (contributor = the invoice's issuer). Returns the
 * statement id.
 */
/** A statement of what an invoice pays its sender, line by line. */
export const createStatementOf = (invoice: InvoiceDoc): Promise<string> =>
  createBillingStatement({
    contributor: invoice.issuerName ?? "Contributor",
    currency: invoice.currency,
    lines: invoice.lineItems.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      unit: "UNIT",
      unitPriceCash: line.unitPriceTaxIncl,
      unitPricePwt: 0,
    })),
    status: isPaidInvoice(invoice) ? "PAID" : "DRAFT",
  });

/* -------------------------------- finance -------------------------------- */

const FINANCE = {
  accounts: { name: "Accounts", model: Accounts },
  transactions: { name: "Transactions", model: AccountTransactions },
  expense: { name: "Expense report", model: ExpenseReport },
  snapshot: { name: "Snapshot", model: SnapshotReport },
};
export type FinanceKind = keyof typeof FINANCE;

/** Creates a finance document; it is filled in with its own editor. */
export const createFinanceDocument = (kind: FinanceKind): Promise<string> =>
  create(FINANCE[kind].name, FINANCE[kind].model);

/* -------------------------------- surveys -------------------------------- */

/** 128-bit unguessable token for the public share link. */
function randomToken(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * The link handed to a respondent. The server that keeps the drive shows the
 * survey itself, so it opens without an account; a drive kept only in this
 * browser has none.
 */
export function surveyShareLink(
  survey: Pick<SurveyDoc, "id" | "shareToken">,
): string | null {
  const { base } = connection();
  if (!base || !survey.shareToken) return null;
  return `${base}/api/ph-operations/s/${survey.id}~${survey.shareToken}`;
}

export async function createSurvey(
  title: string,
  kind: SurveyKind = "SURVEY",
): Promise<string> {
  const id = await create(title || "Untitled survey", Survey);
  const setTitle = Survey.actions.setTitle({ title });
  await (kind === "TEMPLATE"
    ? write(id, setTitle, Survey.actions.setSurveyKind({ kind }))
    : write(id, setTitle));
  return id;
}

export interface FromTemplateInput {
  title: string;
  clientId: string | null;
  clientName: string | null;
}

/**
 * Instantiate a live survey from a template: copy the whole definition into a
 * fresh SURVEY document (reusing the template's section/question/option ids,
 * which are safe to reuse in a new document).
 */
export async function createSurveyFromTemplate(
  template: SurveyDoc,
  input: FromTemplateInput,
): Promise<string> {
  const { actions } = Survey;
  const id = await create(input.title || "Untitled survey", Survey);
  await write(
    id,
    actions.setTitle({ title: input.title }),
    ...(template.description
      ? [actions.setDescription({ description: template.description })]
      : []),
    ...(input.clientId || input.clientName
      ? [
          actions.setRecipient({
            clientId: input.clientId,
            clientName: input.clientName,
          }),
        ]
      : []),
    ...template.sections.map(({ id: sectionId, title, description }) =>
      actions.addSection({ id: sectionId, title, description }),
    ),
    ...template.questions.map((q) =>
      actions.addQuestion({
        id: q.id,
        sectionId: q.sectionId,
        type: q.type,
        title: q.title,
        helpText: q.helpText,
        required: q.required,
        options: q.options,
        ratingScale: q.ratingScale,
        columns: q.columns,
      }),
    ),
  );
  return id;
}

export interface NewSectionInput {
  id?: string;
  title: string;
  description: string | null;
}

export interface QuestionInput {
  id?: string;
  sectionId: string;
  type: SurveyQuestion["type"];
  title: string;
  helpText: string | null;
  required: boolean;
  options: SurveyQuestion["options"];
  ratingScale: SurveyQuestion["ratingScale"];
  columns: SurveyQuestion["columns"];
}

export const surveyApi = {
  setTitle: (docId: string, title: string) =>
    write(docId, Survey.actions.setTitle({ title })),
  setDescription: (docId: string, description: string | null) =>
    write(docId, Survey.actions.setDescription({ description })),
  setKind: (docId: string, kind: SurveyKind) =>
    write(docId, Survey.actions.setSurveyKind({ kind })),
  setRecipient: (
    docId: string,
    clientId: string | null,
    clientName: string | null,
  ) => write(docId, Survey.actions.setRecipient({ clientId, clientName })),
  addSection: (docId: string, input: NewSectionInput) =>
    write(
      docId,
      Survey.actions.addSection({
        id: input.id ?? randomId(),
        title: input.title,
        description: input.description,
      }),
    ),
  updateSection: (
    docId: string,
    id: string,
    patch: { title?: string; description?: string | null },
  ) => write(docId, Survey.actions.updateSection({ id, ...patch })),
  deleteSection: (docId: string, id: string) =>
    write(docId, Survey.actions.deleteSection({ id })),
  reorderSections: (docId: string, order: string[]) =>
    write(docId, Survey.actions.reorderSections({ order })),
  addQuestion: (docId: string, input: QuestionInput) =>
    write(
      docId,
      Survey.actions.addQuestion({ ...input, id: input.id ?? randomId() }),
    ),
  updateQuestion: (
    docId: string,
    id: string,
    config: Omit<QuestionInput, "id" | "sectionId">,
  ) => write(docId, Survey.actions.updateQuestion({ id, ...config })),
  deleteQuestion: (docId: string, id: string) =>
    write(docId, Survey.actions.deleteQuestion({ id })),
  moveQuestion: (docId: string, id: string, sectionId: string) =>
    write(docId, Survey.actions.moveQuestion({ id, sectionId })),
  reorderQuestions: (docId: string, order: string[]) =>
    write(docId, Survey.actions.reorderQuestions({ order })),
  publish: (docId: string) =>
    write(
      docId,
      Survey.actions.publishSurvey({
        shareToken: randomToken(),
        publishedAt: now(),
      }),
    ),
  close: (docId: string) =>
    write(docId, Survey.actions.closeSurvey({ closedAt: now() })),
  reopen: (docId: string) =>
    write(docId, Survey.actions.reopenSurvey({ _: true })),
  regenerateToken: (docId: string) =>
    write(
      docId,
      Survey.actions.regenerateShareToken({ shareToken: randomToken() }),
    ),
  deleteResponse: (docId: string, id: string) =>
    write(docId, Survey.actions.deleteResponse({ id })),
};

/* ------------------------------- Content ------------------------------- */

export async function createContentItem(title: string): Promise<string> {
  const id = await create(title || "Untitled content", Content);
  await write(id, Content.actions.setTitle({ title }));
  return id;
}

export interface NewAssetLinkInput {
  label?: string | null;
  url?: string | null;
  attachmentRef?: `attachment://v${number}:${string}` | null;
  fileName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
}

/** One method per content operation. Ids/timestamps are minted client-side. */
export const contentApi = {
  setTitle: (docId: string, title: string) =>
    write(docId, Content.actions.setTitle({ title })),
  setBrief: (docId: string, brief: string | null) =>
    write(docId, Content.actions.setBrief({ brief })),
  setFormat: (docId: string, format: ContentFormat) =>
    write(docId, Content.actions.setFormat({ format })),
  setChannels: (docId: string, channels: ContentChannel[]) =>
    write(docId, Content.actions.setChannels({ channels })),
  setTargetDate: (docId: string, targetDate: string | null) =>
    write(docId, Content.actions.setTargetDate({ targetDate })),
  setDraftUrl: (docId: string, draftUrl: string | null) =>
    write(docId, Content.actions.setDraftUrl({ draftUrl })),
  setCampaign: (
    docId: string,
    campaignId: string | null,
    campaignName: string | null,
  ) => write(docId, Content.actions.setCampaign({ campaignId, campaignName })),
  addAssetLink: (docId: string, input: NewAssetLinkInput) =>
    write(
      docId,
      Content.actions.addAssetLink({
        id: randomId(),
        label: input.label ?? null,
        url: input.url ?? null,
        attachmentRef: input.attachmentRef ?? null,
        fileName: input.fileName ?? null,
        mimeType: input.mimeType ?? null,
        sizeBytes: input.sizeBytes ?? null,
      }),
    ),
  updateAssetLink: (
    docId: string,
    id: string,
    patch: { label?: string | null; url?: string },
  ) => write(docId, Content.actions.updateAssetLink({ id, ...patch })),
  removeAssetLink: (docId: string, id: string) =>
    write(docId, Content.actions.removeAssetLink({ id })),
  assignOwner: (docId: string, owner: string) =>
    write(
      docId,
      Content.actions.assignOwner({
        owner,
        timestamp: now(),
      }),
    ),
  advanceStage: (
    docId: string,
    toStage: ContentStage,
    opts: { actor?: string | null; note?: string | null } = {},
  ) =>
    write(
      docId,
      Content.actions.advanceStage({
        eventId: randomId(),
        toStage,
        actor: opts.actor ?? null,
        note: opts.note ?? null,
        timestamp: now(),
      }),
    ),
  publish: (
    docId: string,
    publishedUrl: string,
    publishedDate: string,
    opts: { actor?: string | null; note?: string | null } = {},
  ) =>
    write(
      docId,
      Content.actions.publish({
        eventId: randomId(),
        publishedUrl,
        publishedDate,
        actor: opts.actor ?? null,
        note: opts.note ?? null,
        timestamp: now(),
      }),
    ),
  park: (docId: string, reason: string, actor: string | null = null) =>
    write(
      docId,
      Content.actions.park({
        eventId: randomId(),
        reason,
        actor,
        timestamp: now(),
      }),
    ),
  kill: (docId: string, reason: string, actor: string | null = null) =>
    write(
      docId,
      Content.actions.kill({
        eventId: randomId(),
        reason,
        actor,
        timestamp: now(),
      }),
    ),
  resume: (docId: string, actor: string | null = null) =>
    write(
      docId,
      Content.actions.resume({
        eventId: randomId(),
        actor,
        timestamp: now(),
      }),
    ),
};
