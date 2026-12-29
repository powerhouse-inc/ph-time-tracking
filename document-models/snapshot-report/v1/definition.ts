/**
 * Version 1 of the Snapshot Report document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const AccountType = ph.enum("AccountType", {
  values: ["Source", "Internal", "Destination", "External"],
});

export const TokenBalance = ph.object("TokenBalance", {
  fields: {
    id: ph.OID({ required: true }),
    token: ph.Currency({ required: true }),
    amount: ph.AmountCurrency({ required: true }),
  },
});

export const TransactionDirection = ph.enum("TransactionDirection", {
  values: ["INFLOW", "OUTFLOW"],
});

export const TransactionFlowType = ph.enum("TransactionFlowType", {
  values: ["TopUp", "Return", "Internal", "External", "Swap"],
});

export const SnapshotTransaction = ph.object("SnapshotTransaction", {
  fields: {
    id: ph.OID({ required: true }),
    transactionId: ph.String({ required: true }),
    counterParty: ph.EthereumAddress(),
    amount: ph.AmountCurrency({ required: true }),
    datetime: ph.DateTime({ required: true }),
    txHash: ph.String({ required: true }),
    token: ph.Currency({ required: true }),
    blockNumber: ph.Int(),
    direction: ph.ref(TransactionDirection, { required: true }),
    flowType: ph.ref(TransactionFlowType),
    counterPartyAccountId: ph.OID(),
  },
});

export const SnapshotAccount = ph.object("SnapshotAccount", {
  fields: {
    id: ph.OID({ required: true }),
    accountId: ph.OID({ required: true }),
    accountAddress: ph.String({ required: true }),
    accountName: ph.String({ required: true }),
    type: ph.ref(AccountType, { required: true }),
    accountTransactionsId: ph.PHID(),
    startingBalances: ph.list(ph.ref(TokenBalance, { required: true }), {
      required: true,
    }),
    endingBalances: ph.list(ph.ref(TokenBalance, { required: true }), {
      required: true,
    }),
    transactions: ph.list(ph.ref(SnapshotTransaction, { required: true }), {
      required: true,
    }),
  },
});

export const SnapshotReportState = ph.object("SnapshotReportState", {
  fields: {
    ownerIds: ph.list(ph.PHID({ required: true }), { required: true }),
    accountsDocumentId: ph.PHID(),
    startDate: ph.DateTime(),
    endDate: ph.DateTime(),
    reportName: ph.String(),
    reportPeriodStart: ph.DateTime(),
    reportPeriodEnd: ph.DateTime(),
    snapshotAccounts: ph.list(ph.ref(SnapshotAccount, { required: true }), {
      required: true,
    }),
  },
});

export const AccountTypeInput = ph.enum("AccountTypeInput", {
  values: ["Source", "Internal", "Destination", "External"],
});

export const TransactionDirectionInput = ph.enum("TransactionDirectionInput", {
  values: ["INFLOW", "OUTFLOW"],
});

export const TransactionFlowTypeInput = ph.enum("TransactionFlowTypeInput", {
  values: ["TopUp", "Return", "Internal", "External", "Swap"],
});

export const SetReportConfigInput = ph.input("SetReportConfigInput", {
  fields: {
    reportName: ph.String(),
    startDate: ph.DateTime(),
    endDate: ph.DateTime(),
    accountsDocumentId: ph.PHID(),
  },
});

export const SetAccountsDocumentInput = ph.input("SetAccountsDocumentInput", {
  fields: { accountsDocumentId: ph.PHID({ required: true }) },
});

export const SetPeriodInput = ph.input("SetPeriodInput", {
  fields: {
    startDate: ph.DateTime({ required: true }),
    endDate: ph.DateTime({ required: true }),
  },
});

export const AddOwnerIdInput = ph.input("AddOwnerIdInput", {
  fields: { ownerId: ph.PHID({ required: true }) },
});

export const SetPeriodStartInput = ph.input("SetPeriodStartInput", {
  fields: { periodStart: ph.DateTime({ required: true }) },
});

export const SetPeriodEndInput = ph.input("SetPeriodEndInput", {
  fields: { periodEnd: ph.DateTime({ required: true }) },
});

export const RemoveOwnerIdInput = ph.input("RemoveOwnerIdInput", {
  fields: { ownerId: ph.PHID({ required: true }) },
});

export const AddSnapshotAccountInput = ph.input("AddSnapshotAccountInput", {
  fields: {
    id: ph.OID({ required: true }),
    accountId: ph.OID({ required: true }),
    accountAddress: ph.String({ required: true }),
    accountName: ph.String({ required: true }),
    type: ph.ref(AccountTypeInput, { required: true }),
    accountTransactionsId: ph.PHID(),
  },
});

export const UpdateSnapshotAccountTypeInput = ph.input(
  "UpdateSnapshotAccountTypeInput",
  {
    fields: {
      id: ph.OID({ required: true }),
      type: ph.ref(AccountTypeInput, { required: true }),
    },
  },
);

export const RemoveSnapshotAccountInput = ph.input(
  "RemoveSnapshotAccountInput",
  { fields: { id: ph.OID({ required: true }) } },
);

export const SetStartingBalanceInput = ph.input("SetStartingBalanceInput", {
  fields: {
    accountId: ph.OID({ required: true }),
    balanceId: ph.OID({ required: true }),
    token: ph.Currency({ required: true }),
    amount: ph.AmountCurrency({ required: true }),
  },
});

export const SetEndingBalanceInput = ph.input("SetEndingBalanceInput", {
  fields: {
    accountId: ph.OID({ required: true }),
    balanceId: ph.OID({ required: true }),
    token: ph.Currency({ required: true }),
    amount: ph.AmountCurrency({ required: true }),
  },
});

export const RemoveStartingBalanceInput = ph.input(
  "RemoveStartingBalanceInput",
  {
    fields: {
      accountId: ph.OID({ required: true }),
      balanceId: ph.OID({ required: true }),
    },
  },
);

export const RemoveEndingBalanceInput = ph.input("RemoveEndingBalanceInput", {
  fields: {
    accountId: ph.OID({ required: true }),
    balanceId: ph.OID({ required: true }),
  },
});

export const AddTransactionInput = ph.input("AddTransactionInput", {
  fields: {
    accountId: ph.OID({ required: true }),
    id: ph.OID({ required: true }),
    transactionId: ph.String({ required: true }),
    counterParty: ph.EthereumAddress(),
    amount: ph.AmountCurrency({ required: true }),
    datetime: ph.DateTime({ required: true }),
    txHash: ph.String({ required: true }),
    token: ph.Currency({ required: true }),
    blockNumber: ph.Int(),
    direction: ph.ref(TransactionDirectionInput, { required: true }),
    flowType: ph.ref(TransactionFlowTypeInput),
    counterPartyAccountId: ph.OID(),
  },
});

export const RemoveTransactionInput = ph.input("RemoveTransactionInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const UpdateTransactionFlowTypeInput = ph.input(
  "UpdateTransactionFlowTypeInput",
  {
    fields: {
      id: ph.OID({ required: true }),
      flowType: ph.ref(TransactionFlowTypeInput, { required: true }),
    },
  },
);

export const RecalculateFlowTypesInput = ph.input("RecalculateFlowTypesInput", {
  fields: { _: ph.String() },
});

export const snapshotReportModel = defineDocumentModel({
  id: "powerhouse/snapshot-report",
  name: "Snapshot Report",
  description:
    "Document model for creating snapshot reports that track fund flows through categorized accounts over a specified accounting period",
  extension: "",
  version: 1,
  author: { name: "Powerhouse", website: "https://www.powerhouse.inc/" },

  scopes: {
    global: {
      schema: SnapshotReportState,
      initialValue: {
        ownerIds: [],
        accountsDocumentId: null,
        startDate: null,
        endDate: null,
        reportName: null,
        reportPeriodStart: null,
        reportPeriodEnd: null,
        snapshotAccounts: [],
      },
    },
  },
});
