/**
 * Version 1 of the ExpenseReport document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const ExpenseReportStatus = ph.enum("ExpenseReportStatus", {
  values: ["DRAFT", "REVIEW", "FINAL"],
});

export const GroupTotals = ph.object("GroupTotals", {
  fields: {
    group: ph.ID(),
    totalBudget: ph.Float(),
    totalForecast: ph.Float(),
    totalActuals: ph.Float(),
    totalPayments: ph.Float(),
  },
});

export const LineItem = ph.object("LineItem", {
  fields: {
    id: ph.ID(),
    label: ph.String(),
    group: ph.ID(),
    budget: ph.Float(),
    actuals: ph.Float(),
    forecast: ph.Float(),
    payments: ph.Float(),
    comments: ph.String(),
  },
});

export const Wallet = ph.object("Wallet", {
  fields: {
    name: ph.String(),
    wallet: ph.EthereumAddress(),
    totals: ph.list(ph.ref(GroupTotals)),
    billingStatements: ph.list(ph.OID()),
    lineItems: ph.list(ph.ref(LineItem)),
    accountDocumentId: ph.PHID(),
    accountTransactionsDocumentId: ph.PHID(),
  },
});

export const LineItemGroup = ph.object("LineItemGroup", {
  fields: {
    id: ph.ID({ required: true }),
    label: ph.String(),
    parentId: ph.ID(),
  },
});

export const ExpenseReportState = ph.object("ExpenseReportState", {
  fields: {
    ownerId: ph.PHID(),
    status: ph.ref(ExpenseReportStatus, { required: true }),
    wallets: ph.list(ph.ref(Wallet, { required: true }), { required: true }),
    groups: ph.list(ph.ref(LineItemGroup, { required: true }), {
      required: true,
    }),
    periodStart: ph.DateTime(),
    periodEnd: ph.DateTime(),
    startDate: ph.DateTime(),
    endDate: ph.DateTime(),
  },
});

export const AddWalletInput = ph.input("AddWalletInput", {
  fields: { wallet: ph.EthereumAddress({ required: true }), name: ph.String() },
});

export const RemoveWalletInput = ph.input("RemoveWalletInput", {
  fields: { wallet: ph.EthereumAddress({ required: true }) },
});

export const AddBillingStatementInput = ph.input("AddBillingStatementInput", {
  fields: {
    wallet: ph.EthereumAddress({ required: true }),
    billingStatementId: ph.OID({ required: true }),
  },
});

export const RemoveBillingStatementInput = ph.input(
  "RemoveBillingStatementInput",
  {
    fields: {
      wallet: ph.EthereumAddress({ required: true }),
      billingStatementId: ph.OID({ required: true }),
    },
  },
);

export const LineItemInput = ph.input("LineItemInput", {
  fields: {
    id: ph.ID({ required: true }),
    label: ph.String(),
    group: ph.ID(),
    budget: ph.Float(),
    actuals: ph.Float(),
    forecast: ph.Float(),
    payments: ph.Float(),
    comments: ph.String(),
  },
});

export const AddLineItemInput = ph.input("AddLineItemInput", {
  fields: {
    wallet: ph.EthereumAddress({ required: true }),
    lineItem: ph.ref(LineItemInput, { required: true }),
  },
});

export const UpdateLineItemInput = ph.input("UpdateLineItemInput", {
  fields: {
    wallet: ph.EthereumAddress({ required: true }),
    lineItemId: ph.ID({ required: true }),
    label: ph.String(),
    group: ph.ID(),
    budget: ph.Float(),
    actuals: ph.Float(),
    forecast: ph.Float(),
    payments: ph.Float(),
    comments: ph.String(),
  },
});

export const RemoveLineItemInput = ph.input("RemoveLineItemInput", {
  fields: {
    wallet: ph.EthereumAddress({ required: true }),
    lineItemId: ph.ID({ required: true }),
  },
});

export const AddLineItemGroupInput = ph.input("AddLineItemGroupInput", {
  fields: {
    id: ph.ID({ required: true }),
    label: ph.String(),
    parentId: ph.ID(),
  },
});

export const UpdateLineItemGroupInput = ph.input("UpdateLineItemGroupInput", {
  fields: {
    id: ph.ID({ required: true }),
    label: ph.String(),
    parentId: ph.ID(),
  },
});

export const RemoveLineItemGroupInput = ph.input("RemoveLineItemGroupInput", {
  fields: { id: ph.ID({ required: true }) },
});

export const GroupTotalsInput = ph.input("GroupTotalsInput", {
  fields: {
    group: ph.ID({ required: true }),
    totalBudget: ph.Float(),
    totalForecast: ph.Float(),
    totalActuals: ph.Float(),
    totalPayments: ph.Float(),
  },
});

export const SetGroupTotalsInput = ph.input("SetGroupTotalsInput", {
  fields: {
    wallet: ph.EthereumAddress({ required: true }),
    groupTotals: ph.ref(GroupTotalsInput, { required: true }),
  },
});

export const RemoveGroupTotalsInput = ph.input("RemoveGroupTotalsInput", {
  fields: {
    wallet: ph.EthereumAddress({ required: true }),
    groupId: ph.ID({ required: true }),
  },
});

export const SetPeriodStartInput = ph.input("SetPeriodStartInput", {
  fields: { periodStart: ph.DateTime({ required: true }) },
});

export const SetPeriodEndInput = ph.input("SetPeriodEndInput", {
  fields: { periodEnd: ph.DateTime({ required: true }) },
});

export const UpdateWalletInput = ph.input("UpdateWalletInput", {
  fields: {
    address: ph.EthereumAddress({ required: true }),
    name: ph.String(),
    accountDocumentId: ph.PHID(),
    accountTransactionsDocumentId: ph.PHID(),
  },
});

export const SetOwnerIdInput = ph.input("SetOwnerIdInput", {
  fields: { ownerId: ph.PHID({ required: true }) },
});

export const ExpenseReportStatusInput = ph.enum("ExpenseReportStatusInput", {
  values: ["DRAFT", "REVIEW", "FINAL"],
});

export const SetStatusInput = ph.input("SetStatusInput", {
  fields: { status: ph.ref(ExpenseReportStatusInput, { required: true }) },
});

export const SetPeriodInput = ph.input("SetPeriodInput", {
  fields: { startDate: ph.DateTime(), endDate: ph.DateTime() },
});

export const expenseReportModel = defineDocumentModel({
  id: "powerhouse/expense-report",
  name: "ExpenseReport",
  description:
    "A document that contains expenses for n amount wallets across different dimensions, such as expense types and categories. The flow inside a new expense report starts with the user adding wallets that would represent the expenses. Each wallet would be able to extract the expenses from the list of billing statements that are added to the wallet. From the billing statements, the line items inside the wallet are built with the rich data. For example, a line item has a tag that could be directly linked to a LineItemGroup by the group field. Once all line items are added to the Wallet.lineItems list, the next Wallet.totals field could start being populated. This Wallet.total field holds a list of GroupTotals. These group totals aggregate the line item values by the group they belong to. Once the Wallet.totals is finished, the user will be able to see a full expense report. The last steps for the user are to set the periodStart and periodEnd fields to complete the report. ",
  extension: "",
  version: 1,
  author: { name: "Powerhouse", website: "https://powerhouse.inc" },

  scopes: {
    global: {
      schema: ExpenseReportState,
      initialValue: {
        ownerId: null,
        status: "DRAFT",
        wallets: [],
        groups: [
          {
            id: "57b0fdd7-51f5-4725-8a05-7ab3c15d90c2",
            label: "Headcount Expenses",
            parentId: null,
          },
          {
            id: "4971def8-64f8-4eab-b69b-a869d10452c2",
            label: "Non-Headcount Expenses",
            parentId: null,
          },
          {
            id: "e27b7f51-dc22-4ebe-8659-4e41824ae58c",
            label: "Travel & Entertainment",
            parentId: "57b0fdd7-51f5-4725-8a05-7ab3c15d90c2",
          },
          {
            id: "e4dce6df-1aa6-4861-b9f4-d861ad74d66c",
            label: "Compensation & Benefits",
            parentId: "57b0fdd7-51f5-4725-8a05-7ab3c15d90c2",
          },
          {
            id: "92e445ba-96af-4793-ae01-9b71035174ba",
            label: "Marketing Expense",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "778dbd41-3d4a-4c8f-9004-7797f04e5b40",
            label: "Admin Expense",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "5f024d53-7d0e-4818-9661-256aee69709d",
            label: "Professional Services",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "659337f4-01c3-495a-89d7-c177c4137620",
            label: "Cost of Goods Sold",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "1d6f0601-966a-4982-811d-981ac28db0b4",
            label: "Software Development Expense",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "800dac9a-5665-4826-a972-b3170c789d92",
            label: "Income Tax Expense",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "30ed3523-c15a-411f-a8f6-7bb6b978f6f8",
            label: "Software Expense",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "ba7688ad-1329-4344-8f8a-e0f27dc648b8",
            label: "Gas Expense",
            parentId: "4971def8-64f8-4eab-b69b-a869d10452c2",
          },
          {
            id: "465367d1-636a-45a1-9e43-4a48dd074918",
            label: "Budget",
            parentId: null,
          },
          {
            id: "aa5b7188-2231-445e-9f3d-7e5d1ce5754f",
            label: "Interest Income",
            parentId: null,
          },
          {
            id: "d1e9bd15-930d-4faa-ba61-8f2a3b1d0e8f",
            label: "Other Income Expense (Non-operating)",
            parentId: null,
          },
          {
            id: "133b762c-a240-4a42-8bf6-9c29b3675f91",
            label: "Other Income",
            parentId: null,
          },
          {
            id: "1c61e841-c599-4c38-944a-7c9450c27d17",
            label: "Current Asset",
            parentId: null,
          },
          {
            id: "5a33a954-09d0-4ddd-95fc-c56853de4dbd",
            label: "Fixed Asset",
            parentId: null,
          },
          {
            id: "75130e59-7c11-44ae-980c-eaa4968a4a56",
            label: "Non-Current Asset",
            parentId: null,
          },
          {
            id: "b3091879-f549-4227-beef-c8d4947be2e7",
            label: "Current Liability",
            parentId: null,
          },
          {
            id: "2f64aca7-38db-4ff4-8cc5-8e0952c23151",
            label: "Non-current Liability",
            parentId: null,
          },
          {
            id: "42e480eb-9790-49ed-af35-3ab124af556e",
            label: "Owner Equity",
            parentId: null,
          },
          {
            id: "248f0af0-74b1-4fd9-9e7f-3d723f5c4c56",
            label: "Equity",
            parentId: null,
          },
          {
            id: "5044752a-5618-4ab2-90b7-54b5d95e38cf",
            label: "Adjustment A/C",
            parentId: null,
          },
          {
            id: "566fede7-b593-43d0-84b6-50301e5a84ed",
            label: "Temporary Holding Account",
            parentId: null,
          },
          {
            id: "f0077e3f-2931-4637-8715-ba3a01ce3786",
            label: "Other",
            parentId: null,
          },
          {
            id: "470504f0-a89f-4555-a46e-667c74240238",
            label: "Internal Transfers",
            parentId: null,
          },
          {
            id: "121482a1-b69f-4511-g46f-267c24450238",
            label: "Uncategorized",
            parentId: null,
          },
        ],
        periodStart: null,
        periodEnd: null,
        startDate: null,
        endDate: null,
      },
    },
  },
});
