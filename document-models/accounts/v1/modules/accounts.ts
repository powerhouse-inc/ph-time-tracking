/**
 * The Accounts accounts operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  accountsModel,
  AddAccountInput,
  DeleteAccountInput,
  UpdateAccountInput,
  UpdateKycStatusInput,
} from "../definition.js";

export const accountsAccounts = accountsModel.module("accounts", {
  operations: (scopes) => ({
    addAccount: scopes.global({
      input: AddAccountInput,
      reduce(state, _input, { action }) {
        state.accounts.push({
          id: action.input.id,
          account: action.input.account || "",
          name: action.input.name || "",
          budgetPath: action.input.budgetPath || "",
          accountTransactionsId: action.input.accountTransactionsId || "",
          chain: action.input.chain || [],
          type: action.input.type,
          owners: action.input.owners || [],
          KycAmlStatus: action.input.KycAmlStatus || "PENDING",
        });
      },
    }),
    updateAccount: scopes.global({
      input: UpdateAccountInput,
      reduce(state, _input, { action }) {
        const account = state.accounts.find(
          (account) => account.id === action.input.id,
        );
        if (!account) {
          throw new Error(`Account with id ${action.input.id} not found`);
        }
        // Only update fields that are provided (not undefined/null)
        if (action.input.account) account.account = action.input.account;
        if (action.input.name) account.name = action.input.name;
        if (action.input.budgetPath)
          account.budgetPath = action.input.budgetPath;
        if (action.input.accountTransactionsId)
          account.accountTransactionsId = action.input.accountTransactionsId;
        if (action.input.chain) account.chain = action.input.chain;
        if (action.input.type) account.type = action.input.type;
        if (action.input.owners) account.owners = action.input.owners;
        if (action.input.KycAmlStatus)
          account.KycAmlStatus = action.input.KycAmlStatus;
      },
    }),
    deleteAccount: scopes.global({
      input: DeleteAccountInput,
      reduce(state, _input, { action }) {
        state.accounts = state.accounts.filter(
          (account) => account.id !== action.input.id,
        );
      },
    }),
    updateKycStatus: scopes.global({
      input: UpdateKycStatusInput,
      reduce(state, _input, { action }) {
        const account = state.accounts.find(
          (account) => account.id === action.input.id,
        );
        if (!account) {
          throw new Error(`Account with id ${action.input.id} not found`);
        }
        account.KycAmlStatus = action.input.KycAmlStatus;
      },
    }),
  }),
});
