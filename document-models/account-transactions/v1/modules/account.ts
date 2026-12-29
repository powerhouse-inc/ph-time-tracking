/**
 * The AccountTransactions account operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import { accountTransactionsModel, SetAccountInput } from "../definition.js";

export const accountTransactionsAccount = accountTransactionsModel.module(
  "account",
  {
    operations: (scopes) => ({
      setAccount: scopes.global({
        input: SetAccountInput,
        reduce(state, _input, { action }) {
          state.account.account = action.input.account;
          state.account.name = action.input.name;
          state.account.budgetPath = action.input.budgetPath || null;
          state.account.accountTransactionsId =
            action.input.accountTransactionsId || null;
          state.account.chain = action.input.chain || null;
          state.account.type = action.input.type || null;
          state.account.owners = action.input.owners || null;
          state.account.KycAmlStatus = action.input.KycAmlStatus || null;
        },
      }),
    }),
  },
);
