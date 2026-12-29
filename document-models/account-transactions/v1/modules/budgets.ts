/**
 * The AccountTransactions budgets operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  accountTransactionsModel,
  AddBudgetInput,
  DeleteBudgetInput,
  UpdateBudgetInput,
} from "../definition.js";

export const accountTransactionsBudgets = accountTransactionsModel.module(
  "budgets",
  {
    operations: (scopes) => ({
      addBudget: scopes.global({
        input: AddBudgetInput,
        reduce(state, _input, { action }) {
          state.budgets.push({
            id: action.input.id,
            name: action.input.name || null,
          });
        },
      }),
      updateBudget: scopes.global({
        input: UpdateBudgetInput,
        reduce(state, _input, { action }) {
          const budget = state.budgets.find(
            (budget) => budget.id === action.input.id,
          );
          if (!budget) {
            throw new Error(`Budget with id ${action.input.id} not found`);
          }
          if (action.input.name !== undefined && action.input.name !== null) {
            budget.name = action.input.name;
          }
        },
      }),
      deleteBudget: scopes.global({
        input: DeleteBudgetInput,
        reduce(state, _input, { action }) {
          state.budgets = state.budgets.filter(
            (budget) => budget.id !== action.input.id,
          );
        },
      }),
    }),
  },
);
