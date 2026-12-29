/**
 * Version 1 of the AccountTransactions document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const Account = ph.object("Account", {
  fields: {
    id: ph.OID({ required: true }),
    account: ph.String({ required: true }),
    name: ph.String({ required: true }),
    budgetPath: ph.String(),
    accountTransactionsId: ph.PHID(),
    chain: ph.list(ph.String({ required: true })),
    type: ph.String(),
    owners: ph.list(ph.String({ required: true })),
    KycAmlStatus: ph.String(),
  },
});

export const TransactionDetails = ph.object("TransactionDetails", {
  fields: {
    txHash: ph.String({ required: true }),
    token: ph.Currency({ required: true }),
    blockNumber: ph.Int(),
    uniqueId: ph.String(),
  },
});

export const TransactionDirection = ph.enum("TransactionDirection", {
  values: ["INFLOW", "OUTFLOW"],
});

export const TransactionEntry = ph.object("TransactionEntry", {
  fields: {
    id: ph.ID({ required: true }),
    counterParty: ph.EthereumAddress(),
    amount: ph.AmountCurrency({ required: true }),
    datetime: ph.DateTime({ required: true }),
    details: ph.ref(TransactionDetails, { required: true }),
    budget: ph.OID(),
    accountingPeriod: ph.String({ required: true }),
    direction: ph.ref(TransactionDirection, { required: true }),
  },
});

export const Budget = ph.object("Budget", {
  fields: { id: ph.OID({ required: true }), name: ph.OLabel() },
});

export const AccountTransactionsState = ph.object("AccountTransactionsState", {
  fields: {
    account: ph.ref(Account, { required: true }),
    transactions: ph.list(ph.ref(TransactionEntry, { required: true }), {
      required: true,
    }),
    budgets: ph.list(ph.ref(Budget, { required: true }), { required: true }),
  },
});

export const TransactionDirectionInput = ph.enum("TransactionDirectionInput", {
  values: ["INFLOW", "OUTFLOW"],
});

export const SetAccountInput = ph.input("SetAccountInput", {
  fields: {
    id: ph.OID({ required: true }),
    account: ph.String({ required: true }),
    name: ph.String({ required: true }),
    budgetPath: ph.String(),
    accountTransactionsId: ph.PHID(),
    chain: ph.list(ph.String({ required: true })),
    type: ph.String(),
    owners: ph.list(ph.String({ required: true })),
    KycAmlStatus: ph.String(),
  },
});

export const AddTransactionInput = ph.input("AddTransactionInput", {
  fields: {
    id: ph.ID({ required: true }),
    counterParty: ph.EthereumAddress(),
    amount: ph.AmountCurrency({ required: true }),
    datetime: ph.DateTime({ required: true }),
    txHash: ph.String({ required: true }),
    token: ph.Currency({ required: true }),
    blockNumber: ph.Int(),
    uniqueId: ph.String(),
    budget: ph.OID(),
    accountingPeriod: ph.String({ required: true }),
    direction: ph.ref(TransactionDirectionInput, { required: true }),
  },
});

export const UpdateTransactionInput = ph.input("UpdateTransactionInput", {
  fields: {
    id: ph.ID({ required: true }),
    counterParty: ph.EthereumAddress(),
    amount: ph.AmountCurrency(),
    datetime: ph.DateTime(),
    txHash: ph.String(),
    token: ph.Currency(),
    blockNumber: ph.Int(),
    uniqueId: ph.String(),
    budget: ph.OID(),
    accountingPeriod: ph.String(),
    direction: ph.ref(TransactionDirectionInput),
  },
});

export const DeleteTransactionInput = ph.input("DeleteTransactionInput", {
  fields: { id: ph.ID({ required: true }) },
});

export const UpdateTransactionPeriodInput = ph.input(
  "UpdateTransactionPeriodInput",
  {
    fields: {
      id: ph.ID({ required: true }),
      accountingPeriod: ph.String({ required: true }),
    },
  },
);

export const AddBudgetInput = ph.input("AddBudgetInput", {
  fields: { id: ph.OID({ required: true }), name: ph.OLabel() },
});

export const UpdateBudgetInput = ph.input("UpdateBudgetInput", {
  fields: { id: ph.OID({ required: true }), name: ph.OLabel() },
});

export const DeleteBudgetInput = ph.input("DeleteBudgetInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const accountTransactionsModel = defineDocumentModel({
  id: "powerhouse/account-transactions",
  name: "AccountTransactions",
  description:
    "The AccountTransactions doc model is designed to track and manage all transactions associated with various accounts. Each transaction entry records critical details such as the source and destination accounts, transaction amount, timestamp, and specific transaction details tailored to the type of transaction (e.g., cryptocurrency or bank-related)",
  extension: "",
  version: 1,
  author: { name: "Powerhouse", website: "https://powerhouse.inc" },

  scopes: {
    global: {
      schema: AccountTransactionsState,
      initialValue: {
        account: {
          id: "",
          account: "",
          name: "",
          budgetPath: null,
          accountTransactionsId: null,
          chain: null,
          type: null,
          owners: null,
          KycAmlStatus: null,
        },
        transactions: [],
        budgets: [],
      },
    },
  },
});
