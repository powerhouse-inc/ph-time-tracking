import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { AccountTransactionsPHState } from "document-models/account-transactions/v1";
import type { SetAccountAction } from "./account/actions.js";
import type {
  AddBudgetAction,
  DeleteBudgetAction,
  UpdateBudgetAction,
} from "./budgets/actions.js";
import type {
  AddTransactionAction,
  DeleteTransactionAction,
  UpdateTransactionAction,
  UpdateTransactionPeriodAction,
} from "./transactions/actions.js";

import { accountTransactionsAccountOperations } from "../src/reducers/account.js";
import { accountTransactionsBudgetsOperations } from "../src/reducers/budgets.js";
import { accountTransactionsTransactionsOperations } from "../src/reducers/transactions.js";

import {
  AddBudgetInputSchema,
  AddTransactionInputSchema,
  DeleteBudgetInputSchema,
  DeleteTransactionInputSchema,
  SetAccountInputSchema,
  UpdateBudgetInputSchema,
  UpdateTransactionInputSchema,
  UpdateTransactionPeriodInputSchema,
} from "./schema/zod.js";

const schemaMemo = new Map<() => unknown, unknown>();

function memoizedSchema<T>(makeSchema: () => T): T {
  let schema = schemaMemo.get(makeSchema) as T | undefined;
  if (schema === undefined) {
    schema = makeSchema();
    schemaMemo.set(makeSchema, schema);
  }
  return schema;
}

const stateReducer: StateReducer<AccountTransactionsPHState> = (
  state,
  action,
  dispatch,
) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "SET_ACCOUNT": {
      memoizedSchema(SetAccountInputSchema).parse(action.input);

      accountTransactionsAccountOperations.setAccountOperation(
        state.global,
        action as SetAccountAction,
        dispatch,
      );

      break;
    }

    case "ADD_TRANSACTION": {
      memoizedSchema(AddTransactionInputSchema).parse(action.input);

      accountTransactionsTransactionsOperations.addTransactionOperation(
        state.global,
        action as AddTransactionAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_TRANSACTION": {
      memoizedSchema(UpdateTransactionInputSchema).parse(action.input);

      accountTransactionsTransactionsOperations.updateTransactionOperation(
        state.global,
        action as UpdateTransactionAction,
        dispatch,
      );

      break;
    }

    case "DELETE_TRANSACTION": {
      memoizedSchema(DeleteTransactionInputSchema).parse(action.input);

      accountTransactionsTransactionsOperations.deleteTransactionOperation(
        state.global,
        action as DeleteTransactionAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_TRANSACTION_PERIOD": {
      memoizedSchema(UpdateTransactionPeriodInputSchema).parse(action.input);

      accountTransactionsTransactionsOperations.updateTransactionPeriodOperation(
        state.global,
        action as UpdateTransactionPeriodAction,
        dispatch,
      );

      break;
    }

    case "ADD_BUDGET": {
      memoizedSchema(AddBudgetInputSchema).parse(action.input);

      accountTransactionsBudgetsOperations.addBudgetOperation(
        state.global,
        action as AddBudgetAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_BUDGET": {
      memoizedSchema(UpdateBudgetInputSchema).parse(action.input);

      accountTransactionsBudgetsOperations.updateBudgetOperation(
        state.global,
        action as UpdateBudgetAction,
        dispatch,
      );

      break;
    }

    case "DELETE_BUDGET": {
      memoizedSchema(DeleteBudgetInputSchema).parse(action.input);

      accountTransactionsBudgetsOperations.deleteBudgetOperation(
        state.global,
        action as DeleteBudgetAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<AccountTransactionsPHState> =
  createReducer(stateReducer);
