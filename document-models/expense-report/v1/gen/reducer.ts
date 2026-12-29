import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { ExpenseReportPHState } from "document-models/expense-report/v1";
import type {
  AddBillingStatementAction,
  AddLineItemAction,
  AddLineItemGroupAction,
  AddWalletAction,
  RemoveBillingStatementAction,
  RemoveGroupTotalsAction,
  RemoveLineItemAction,
  RemoveLineItemGroupAction,
  RemoveWalletAction,
  SetGroupTotalsAction,
  SetOwnerIdAction,
  SetPeriodAction,
  SetPeriodEndAction,
  SetPeriodStartAction,
  SetStatusAction,
  UpdateLineItemAction,
  UpdateLineItemGroupAction,
  UpdateWalletAction,
} from "./wallet/actions.js";

import { expenseReportWalletOperations } from "../src/reducers/wallet.js";

import {
  AddBillingStatementInputSchema,
  AddLineItemGroupInputSchema,
  AddLineItemInputSchema,
  AddWalletInputSchema,
  RemoveBillingStatementInputSchema,
  RemoveGroupTotalsInputSchema,
  RemoveLineItemGroupInputSchema,
  RemoveLineItemInputSchema,
  RemoveWalletInputSchema,
  SetGroupTotalsInputSchema,
  SetOwnerIdInputSchema,
  SetPeriodEndInputSchema,
  SetPeriodInputSchema,
  SetPeriodStartInputSchema,
  SetStatusInputSchema,
  UpdateLineItemGroupInputSchema,
  UpdateLineItemInputSchema,
  UpdateWalletInputSchema,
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

const stateReducer: StateReducer<ExpenseReportPHState> = (
  state,
  action,
  dispatch,
) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "ADD_WALLET": {
      memoizedSchema(AddWalletInputSchema).parse(action.input);

      expenseReportWalletOperations.addWalletOperation(
        state.global,
        action as AddWalletAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_WALLET": {
      memoizedSchema(RemoveWalletInputSchema).parse(action.input);

      expenseReportWalletOperations.removeWalletOperation(
        state.global,
        action as RemoveWalletAction,
        dispatch,
      );

      break;
    }

    case "ADD_BILLING_STATEMENT": {
      memoizedSchema(AddBillingStatementInputSchema).parse(action.input);

      expenseReportWalletOperations.addBillingStatementOperation(
        state.global,
        action as AddBillingStatementAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_BILLING_STATEMENT": {
      memoizedSchema(RemoveBillingStatementInputSchema).parse(action.input);

      expenseReportWalletOperations.removeBillingStatementOperation(
        state.global,
        action as RemoveBillingStatementAction,
        dispatch,
      );

      break;
    }

    case "ADD_LINE_ITEM": {
      memoizedSchema(AddLineItemInputSchema).parse(action.input);

      expenseReportWalletOperations.addLineItemOperation(
        state.global,
        action as AddLineItemAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_LINE_ITEM": {
      memoizedSchema(UpdateLineItemInputSchema).parse(action.input);

      expenseReportWalletOperations.updateLineItemOperation(
        state.global,
        action as UpdateLineItemAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_LINE_ITEM": {
      memoizedSchema(RemoveLineItemInputSchema).parse(action.input);

      expenseReportWalletOperations.removeLineItemOperation(
        state.global,
        action as RemoveLineItemAction,
        dispatch,
      );

      break;
    }

    case "ADD_LINE_ITEM_GROUP": {
      memoizedSchema(AddLineItemGroupInputSchema).parse(action.input);

      expenseReportWalletOperations.addLineItemGroupOperation(
        state.global,
        action as AddLineItemGroupAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_LINE_ITEM_GROUP": {
      memoizedSchema(UpdateLineItemGroupInputSchema).parse(action.input);

      expenseReportWalletOperations.updateLineItemGroupOperation(
        state.global,
        action as UpdateLineItemGroupAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_LINE_ITEM_GROUP": {
      memoizedSchema(RemoveLineItemGroupInputSchema).parse(action.input);

      expenseReportWalletOperations.removeLineItemGroupOperation(
        state.global,
        action as RemoveLineItemGroupAction,
        dispatch,
      );

      break;
    }

    case "SET_GROUP_TOTALS": {
      memoizedSchema(SetGroupTotalsInputSchema).parse(action.input);

      expenseReportWalletOperations.setGroupTotalsOperation(
        state.global,
        action as SetGroupTotalsAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_GROUP_TOTALS": {
      memoizedSchema(RemoveGroupTotalsInputSchema).parse(action.input);

      expenseReportWalletOperations.removeGroupTotalsOperation(
        state.global,
        action as RemoveGroupTotalsAction,
        dispatch,
      );

      break;
    }

    case "SET_PERIOD_START": {
      memoizedSchema(SetPeriodStartInputSchema).parse(action.input);

      expenseReportWalletOperations.setPeriodStartOperation(
        state.global,
        action as SetPeriodStartAction,
        dispatch,
      );

      break;
    }

    case "SET_PERIOD_END": {
      memoizedSchema(SetPeriodEndInputSchema).parse(action.input);

      expenseReportWalletOperations.setPeriodEndOperation(
        state.global,
        action as SetPeriodEndAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_WALLET": {
      memoizedSchema(UpdateWalletInputSchema).parse(action.input);

      expenseReportWalletOperations.updateWalletOperation(
        state.global,
        action as UpdateWalletAction,
        dispatch,
      );

      break;
    }

    case "SET_OWNER_ID": {
      memoizedSchema(SetOwnerIdInputSchema).parse(action.input);

      expenseReportWalletOperations.setOwnerIdOperation(
        state.global,
        action as SetOwnerIdAction,
        dispatch,
      );

      break;
    }

    case "SET_STATUS": {
      memoizedSchema(SetStatusInputSchema).parse(action.input);

      expenseReportWalletOperations.setStatusOperation(
        state.global,
        action as SetStatusAction,
        dispatch,
      );

      break;
    }

    case "SET_PERIOD": {
      memoizedSchema(SetPeriodInputSchema).parse(action.input);

      expenseReportWalletOperations.setPeriodOperation(
        state.global,
        action as SetPeriodAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<ExpenseReportPHState> =
  createReducer(stateReducer);
