import { describe, expect, it } from "vitest";
import {
  formatTotals,
  isOpenInvoice,
  isOverdue,
  isPaidInvoice,
  trackedLines,
} from "./billing.js";
import { computeProjectHours } from "./delivery.js";
import { fmtDate, webAddress } from "./format.js";
import { computeProfitability } from "./profitability.js";
import type {
  InvoiceDoc,
  RawEntry,
  ScopeOfWorkDoc,
  TimesheetDoc,
  WorkspaceClient,
  WorkspaceProject,
} from "./types.js";

const invoice = (over: Partial<InvoiceDoc>) =>
  ({
    status: "ISSUED",
    currency: "USD",
    dateDue: "2026-12-28",
    payerName: "Aurora",
    totalPriceTaxExcl: 100,
    totalPriceTaxIncl: 120,
    ...over,
  }) as InvoiceDoc;
const project = (over: Partial<WorkspaceProject>) =>
  ({
    localId: "p1",
    name: "Website",
    clientId: "c1",
    hourlyRate: 50,
    ...over,
  }) as WorkspaceProject;
const entry = (over: Partial<RawEntry>) =>
  ({
    projectId: "p1",
    start: "2026-12-28T09:00:00.000Z",
    end: "2026-12-28T11:00:00.000Z",
    billable: true,
    ...over,
  }) as RawEntry;
const sheet = (...entries: RawEntry[]) => ({ entries }) as TimesheetDoc;

describe("invoices", () => {
  it("counts a sent one as open, and never a paid one", () => {
    expect(isOpenInvoice(invoice({}))).toBe(true);
    expect(isOpenInvoice(invoice({ status: "DRAFT" }))).toBe(false);
    const paid = invoice({ status: "PAYMENTRECEIVED" });
    expect([isOpenInvoice(paid), isPaidInvoice(paid)]).toEqual([false, true]);
  });
  it("is late the day after its due day", () => {
    expect(isOverdue(invoice({}), new Date(2026, 11, 28, 23))).toBe(false);
    expect(isOverdue(invoice({}), new Date(2026, 11, 29, 1))).toBe(true);
    const paid = invoice({ status: "PAYMENTCLOSED" });
    expect(isOverdue(paid, new Date(2027, 0, 1))).toBe(false);
  });
  it("never adds two currencies together", () => {
    expect(
      formatTotals([
        invoice({}),
        invoice({}),
        invoice({ currency: "EUR", totalPriceTaxIncl: 30 }),
      ]),
    ).toBe("240 USD · 30 EUR");
    expect(formatTotals([])).toBe("0 USD");
  });
});

it("bills only hours of the client's own projects", () => {
  expect(
    trackedLines(
      [
        entry({}),
        entry({}),
        entry({ projectId: "other" }),
        entry({ projectId: null }),
      ],
      [project({}), project({ localId: "p2", name: "Unused" })],
    ),
  ).toEqual([{ description: "Website", hours: 4, rate: 50 }]);
});

it("holds billable hours against what was really invoiced, without tax", () => {
  const { clients, totals } = computeProfitability(
    [{ localId: "c1", name: "Aurora" } as WorkspaceClient],
    [project({})],
    [sheet(entry({}), entry({ billable: false }), entry({}))],
    [
      invoice({}),
      invoice({ status: "DRAFT" }),
      invoice({ status: "CANCELLED" }),
      invoice({ currency: "EUR" }),
    ],
  );
  expect(clients[0]).toMatchObject({
    trackedValue: 200,
    invoiced: 100,
    unbilled: 100,
  });
  expect(clients[0].projects[0]).toMatchObject({ hours: 6, billableHours: 4 });
  expect(totals.unbilled).toBe(100);
});

it("takes hours from the project linked to the scope before one with its name", () => {
  const sow = {
    projects: [{ id: "s1", title: "Website", code: "WEB" }],
    deliverables: [
      { budgetAnchor: { unit: "Hours", project: "s1", quantity: 10 } },
    ],
  } as ScopeOfWorkDoc;
  const sheets = [
    sheet(entry({}), entry({ projectId: "p2" }), entry({ projectId: "p2" })),
  ];
  const named = project({});
  const other = project({ localId: "p2", name: "Build" });
  expect(computeProjectHours(sow, [named, other], sheets)[0]).toMatchObject({
    budgetedHours: 10,
    trackedHours: 2,
    matchedBy: "name",
  });
  expect(
    computeProjectHours(
      sow,
      [named, { ...other, sowProjectId: "s1" }],
      sheets,
    )[0],
  ).toMatchObject({ trackedHours: 4, matchedBy: "id" });
});

it("shows a day as that day in every time zone", () => {
  expect(fmtDate("2026-07-10")).toBe("Jul 10, 2026");
});

it("links only to the web", () => {
  expect(webAddress("https://x.test/a")).toBe("https://x.test/a");
  for (const bad of [
    "javascript:alert(1)",
    "data:text/html,x",
    "notes",
    "",
    null,
  ])
    expect(webAddress(bad)).toBeUndefined();
});
