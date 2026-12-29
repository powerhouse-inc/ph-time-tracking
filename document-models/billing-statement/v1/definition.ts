/**
 * Version 1 of the Billing Statement document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const BillingStatementUnit = ph.enum("BillingStatementUnit", {
  values: ["MINUTE", "HOUR", "DAY", "UNIT"],
});

export const BillingStatementTag = ph.object("BillingStatementTag", {
  fields: {
    dimension: ph.String({ required: true }),
    value: ph.String({ required: true }),
    label: ph.String(),
  },
});

export const BillingStatementLineItem = ph.object("BillingStatementLineItem", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String({ required: true }),
    quantity: ph.Float({ required: true }),
    unit: ph.ref(BillingStatementUnit, { required: true }),
    unitPricePwt: ph.Float({ required: true }),
    unitPriceCash: ph.Float({ required: true }),
    totalPricePwt: ph.Float({ required: true }),
    totalPriceCash: ph.Float({ required: true }),
    lineItemTag: ph.list(ph.ref(BillingStatementTag, { required: true }), {
      required: true,
    }),
  },
});

export const BillingStatementStatus = ph.enum("BillingStatementStatus", {
  values: ["DRAFT", "ISSUED", "ACCEPTED", "REJECTED", "PAID"],
});

export const BillingStatementState = ph.object("BillingStatementState", {
  fields: {
    contributor: ph.PHID(),
    dateIssued: ph.DateTime({ required: true }),
    dateDue: ph.DateTime(),
    lineItems: ph.list(ph.ref(BillingStatementLineItem, { required: true }), {
      required: true,
    }),
    status: ph.ref(BillingStatementStatus, { required: true }),
    currency: ph.String({ required: true }),
    totalCash: ph.Float({ required: true }),
    totalPowt: ph.Float({ required: true }),
    notes: ph.String(),
  },
});

export const BillingStatementStatusInput = ph.enum(
  "BillingStatementStatusInput",
  { values: ["DRAFT", "ISSUED", "ACCEPTED", "REJECTED", "PAID"] },
);

export const BillingStatementUnitInput = ph.enum("BillingStatementUnitInput", {
  values: ["MINUTE", "HOUR", "DAY", "UNIT"],
});

export const EditBillingStatementInput = ph.input("EditBillingStatementInput", {
  fields: {
    dateIssued: ph.DateTime(),
    dateDue: ph.DateTime(),
    currency: ph.String(),
    notes: ph.String(),
  },
});

export const EditContributorInput = ph.input("EditContributorInput", {
  fields: { contributor: ph.PHID({ required: true }) },
});

export const EditStatusInput = ph.input("EditStatusInput", {
  fields: { status: ph.ref(BillingStatementStatusInput, { required: true }) },
});

export const AddLineItemInput = ph.input("AddLineItemInput", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String({ required: true }),
    quantity: ph.Float({ required: true }),
    unit: ph.ref(BillingStatementUnitInput, { required: true }),
    unitPricePwt: ph.Float({ required: true }),
    unitPriceCash: ph.Float({ required: true }),
    totalPricePwt: ph.Float({ required: true }),
    totalPriceCash: ph.Float({ required: true }),
  },
});

export const EditLineItemInput = ph.input("EditLineItemInput", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String(),
    quantity: ph.Float(),
    unit: ph.ref(BillingStatementUnitInput),
    unitPricePwt: ph.Float(),
    unitPriceCash: ph.Float(),
    totalPricePwt: ph.Float(),
    totalPriceCash: ph.Float(),
  },
});

export const DeleteLineItemInput = ph.input("DeleteLineItemInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const EditLineItemTagInput = ph.input("EditLineItemTagInput", {
  fields: {
    lineItemId: ph.OID({ required: true }),
    dimension: ph.String({ required: true }),
    value: ph.String({ required: true }),
    label: ph.String(),
  },
});

export const billingStatementModel = defineDocumentModel({
  id: "powerhouse/billing-statement",
  name: "Billing Statement",
  description:
    "The Billing Statement Document Model captures a contributor’s issued charges, with itemized line entries and auto-calculated totals in cash and POWT's.",
  extension: "",
  version: 1,
  author: { name: "Powerhouse", website: "https://powerhouse.inc" },

  scopes: {
    global: {
      schema: BillingStatementState,
      initialValue: {
        contributor: null,
        dateIssued: "2025-06-10T15:42:17.873Z",
        dateDue: "2025-06-10T15:42:17.873Z",
        lineItems: [],
        status: "DRAFT",
        currency: "",
        totalCash: 0,
        totalPowt: 0,
        notes: "",
      },
    },
  },
});
