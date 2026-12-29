/**
 * Version 1 of the Accounts document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const AccountType = ph.enum("AccountType", {
  values: ["Source", "Internal", "Destination", "External"],
});

export const KycAmlStatusType = ph.enum("KycAmlStatusType", {
  values: ["PASSED", "PENDING", "FAILED"],
});

export const AccountEntry = ph.object("AccountEntry", {
  fields: {
    id: ph.OID({ required: true }),
    account: ph.String({ required: true }),
    name: ph.String({ required: true }),
    budgetPath: ph.String(),
    accountTransactionsId: ph.PHID(),
    chain: ph.list(ph.String({ required: true })),
    type: ph.ref(AccountType, { required: true }),
    owners: ph.list(ph.String({ required: true })),
    KycAmlStatus: ph.ref(KycAmlStatusType),
  },
});

export const AccountsState = ph.object("AccountsState", {
  fields: {
    accounts: ph.list(ph.ref(AccountEntry, { required: true }), {
      required: true,
    }),
  },
});

export const AccountTypeInput = ph.enum("AccountTypeInput", {
  values: ["Source", "Internal", "Destination", "External"],
});

export const KycAmlStatusTypeInput = ph.enum("KycAmlStatusTypeInput", {
  values: ["PASSED", "PENDING", "FAILED"],
});

export const AddAccountInput = ph.input("AddAccountInput", {
  fields: {
    id: ph.OID({ required: true }),
    account: ph.String({ required: true }),
    name: ph.String({ required: true }),
    budgetPath: ph.String(),
    accountTransactionsId: ph.PHID(),
    chain: ph.list(ph.String({ required: true })),
    type: ph.ref(AccountTypeInput, { required: true }),
    owners: ph.list(ph.String({ required: true })),
    KycAmlStatus: ph.ref(KycAmlStatusTypeInput),
  },
});

export const UpdateAccountInput = ph.input("UpdateAccountInput", {
  fields: {
    id: ph.OID({ required: true }),
    account: ph.String(),
    name: ph.String(),
    budgetPath: ph.String(),
    accountTransactionsId: ph.PHID(),
    chain: ph.list(ph.String({ required: true })),
    type: ph.ref(AccountTypeInput),
    owners: ph.list(ph.String({ required: true })),
    KycAmlStatus: ph.ref(KycAmlStatusTypeInput),
  },
});

export const DeleteAccountInput = ph.input("DeleteAccountInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const UpdateKycStatusInput = ph.input("UpdateKycStatusInput", {
  fields: {
    id: ph.OID({ required: true }),
    KycAmlStatus: ph.ref(KycAmlStatusTypeInput, { required: true }),
  },
});

export const accountsModel = defineDocumentModel({
  id: "powerhouse/accounts",
  name: "Accounts",
  description:
    "Document model for managing accounts with KYC/AML status tracking",
  extension: "",
  version: 1,
  author: { name: "Powerhouse", website: "https://powerhouse.inc" },

  scopes: {
    global: {
      schema: AccountsState,
      initialValue: {
        accounts: [],
      },
    },
  },
});
