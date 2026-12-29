/**
 * The Snapshot Report accounts operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddSnapshotAccountInput,
  RemoveSnapshotAccountInput,
  snapshotReportModel,
  UpdateSnapshotAccountTypeInput,
} from "../definition.js";
import {
  DuplicateAccountError,
  UpdateAccountTypeNotFoundError,
  RemoveAccountNotFoundError,
} from "../errors.js";

export const snapshotReportAccounts = snapshotReportModel.module("accounts", {
  description: "Operations for managing snapshot accounts",
  operations: (scopes) => ({
    addSnapshotAccount: scopes.global({
      description: "Add an account to the snapshot report",
      input: AddSnapshotAccountInput,
      errors: [DuplicateAccountError],
      reduce(state, _input, { action }) {
        const existingAccount = state.snapshotAccounts.find(
          (a) => a.id === action.input.id,
        );
        if (existingAccount) {
          throw new Error(`Account with ID ${action.input.id} already exists`);
        }

        const newAccount = {
          id: action.input.id,
          accountId: action.input.accountId,
          accountAddress: action.input.accountAddress,
          accountName: action.input.accountName,
          type: action.input.type,
          accountTransactionsId: action.input.accountTransactionsId || null,
          startingBalances: [],
          endingBalances: [],
          transactions: [],
        };

        state.snapshotAccounts.push(newAccount);
      },
    }),
    updateSnapshotAccountType: scopes.global({
      description: "Update the type categorization of a snapshot account",
      input: UpdateSnapshotAccountTypeInput,
      errors: [UpdateAccountTypeNotFoundError],
      reduce(state, _input, { action }) {
        const account = state.snapshotAccounts.find(
          (a) => a.id === action.input.id,
        );
        if (!account) {
          throw new Error(`Account with ID ${action.input.id} not found`);
        }

        account.type = action.input.type;
      },
    }),
    removeSnapshotAccount: scopes.global({
      description: "Remove an account from the snapshot report",
      input: RemoveSnapshotAccountInput,
      errors: [RemoveAccountNotFoundError],
      reduce(state, _input, { action }) {
        const accountIndex = state.snapshotAccounts.findIndex(
          (a) => a.id === action.input.id,
        );
        if (accountIndex === -1) {
          throw new Error(`Account with ID ${action.input.id} not found`);
        }

        state.snapshotAccounts.splice(accountIndex, 1);
      },
    }),
  }),
});
