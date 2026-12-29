/**
 * The Snapshot Report balances operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  RemoveEndingBalanceInput,
  RemoveStartingBalanceInput,
  SetEndingBalanceInput,
  SetStartingBalanceInput,
  snapshotReportModel,
} from "../definition.js";
import {
  SetStartingBalanceAccountNotFoundError,
  SetEndingBalanceAccountNotFoundError,
  RemoveStartingBalanceNotFoundError,
  RemoveEndingBalanceNotFoundError,
} from "../errors.js";

export const snapshotReportBalances = snapshotReportModel.module("balances", {
  description: "Operations for managing account token balances",
  operations: (scopes) => ({
    setStartingBalance: scopes.global({
      description:
        "Set or update a starting balance for a token in a snapshot account",
      input: SetStartingBalanceInput,
      errors: [SetStartingBalanceAccountNotFoundError],
      reduce(state, _input, { action }) {
        const account = state.snapshotAccounts.find(
          (a) => a.id === action.input.accountId,
        );
        if (!account) {
          throw new Error(
            `Account with ID ${action.input.accountId} not found`,
          );
        }

        // First check by balanceId
        const existingById = account.startingBalances.find(
          (b) => b.id === action.input.balanceId,
        );
        if (existingById) {
          existingById.token = action.input.token;
          existingById.amount = action.input.amount;
          return;
        }

        // Then check by token to prevent duplicates
        const existingByToken = account.startingBalances.find(
          (b) => b.token === action.input.token,
        );
        if (existingByToken) {
          existingByToken.id = action.input.balanceId;
          existingByToken.amount = action.input.amount;
          return;
        }

        // Only add new if no existing balance for this token
        account.startingBalances.push({
          id: action.input.balanceId,
          token: action.input.token,
          amount: action.input.amount,
        });
      },
    }),
    setEndingBalance: scopes.global({
      description:
        "Set or update an ending balance for a token in a snapshot account",
      input: SetEndingBalanceInput,
      errors: [SetEndingBalanceAccountNotFoundError],
      reduce(state, _input, { action }) {
        const account = state.snapshotAccounts.find(
          (a) => a.id === action.input.accountId,
        );
        if (!account) {
          throw new Error(
            `Account with ID ${action.input.accountId} not found`,
          );
        }

        // First check by balanceId
        const existingById = account.endingBalances.find(
          (b) => b.id === action.input.balanceId,
        );
        if (existingById) {
          existingById.token = action.input.token;
          existingById.amount = action.input.amount;
          return;
        }

        // Then check by token to prevent duplicates
        const existingByToken = account.endingBalances.find(
          (b) => b.token === action.input.token,
        );
        if (existingByToken) {
          existingByToken.id = action.input.balanceId;
          existingByToken.amount = action.input.amount;
          return;
        }

        // Only add new if no existing balance for this token
        account.endingBalances.push({
          id: action.input.balanceId,
          token: action.input.token,
          amount: action.input.amount,
        });
      },
    }),
    removeStartingBalance: scopes.global({
      description: "Remove a starting balance entry from a snapshot account",
      input: RemoveStartingBalanceInput,
      errors: [RemoveStartingBalanceNotFoundError],
      reduce(state, _input, { action }) {
        const account = state.snapshotAccounts.find(
          (a) => a.id === action.input.accountId,
        );
        if (!account) {
          throw new Error(
            `Account with ID ${action.input.accountId} not found`,
          );
        }

        const balanceIndex = account.startingBalances.findIndex(
          (b) => b.id === action.input.balanceId,
        );
        if (balanceIndex === -1) {
          throw new Error(
            `Balance with ID ${action.input.balanceId} not found`,
          );
        }

        account.startingBalances.splice(balanceIndex, 1);
      },
    }),
    removeEndingBalance: scopes.global({
      description: "Remove an ending balance entry from a snapshot account",
      input: RemoveEndingBalanceInput,
      errors: [RemoveEndingBalanceNotFoundError],
      reduce(state, _input, { action }) {
        const account = state.snapshotAccounts.find(
          (a) => a.id === action.input.accountId,
        );
        if (!account) {
          throw new Error(
            `Account with ID ${action.input.accountId} not found`,
          );
        }

        const balanceIndex = account.endingBalances.findIndex(
          (b) => b.id === action.input.balanceId,
        );
        if (balanceIndex === -1) {
          throw new Error(
            `Balance with ID ${action.input.balanceId} not found`,
          );
        }

        account.endingBalances.splice(balanceIndex, 1);
      },
    }),
  }),
});
