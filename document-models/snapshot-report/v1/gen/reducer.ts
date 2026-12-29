import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { SnapshotReportPHState } from "document-models/snapshot-report/v1";
import type {
  AddSnapshotAccountAction,
  RemoveSnapshotAccountAction,
  UpdateSnapshotAccountTypeAction,
} from "./accounts/actions.js";
import type {
  RemoveEndingBalanceAction,
  RemoveStartingBalanceAction,
  SetEndingBalanceAction,
  SetStartingBalanceAction,
} from "./balances/actions.js";
import type {
  AddOwnerIdAction,
  RemoveOwnerIdAction,
  SetAccountsDocumentAction,
  SetPeriodAction,
  SetPeriodEndAction,
  SetPeriodStartAction,
  SetReportConfigAction,
} from "./configuration/actions.js";
import type {
  AddTransactionAction,
  RecalculateFlowTypesAction,
  RemoveTransactionAction,
  UpdateTransactionFlowTypeAction,
} from "./transactions/actions.js";

import { snapshotReportAccountsOperations } from "../src/reducers/accounts.js";
import { snapshotReportBalancesOperations } from "../src/reducers/balances.js";
import { snapshotReportConfigurationOperations } from "../src/reducers/configuration.js";
import { snapshotReportTransactionsOperations } from "../src/reducers/transactions.js";

import {
  AddOwnerIdInputSchema,
  AddSnapshotAccountInputSchema,
  AddTransactionInputSchema,
  RecalculateFlowTypesInputSchema,
  RemoveEndingBalanceInputSchema,
  RemoveOwnerIdInputSchema,
  RemoveSnapshotAccountInputSchema,
  RemoveStartingBalanceInputSchema,
  RemoveTransactionInputSchema,
  SetAccountsDocumentInputSchema,
  SetEndingBalanceInputSchema,
  SetPeriodEndInputSchema,
  SetPeriodInputSchema,
  SetPeriodStartInputSchema,
  SetReportConfigInputSchema,
  SetStartingBalanceInputSchema,
  UpdateSnapshotAccountTypeInputSchema,
  UpdateTransactionFlowTypeInputSchema,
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

const stateReducer: StateReducer<SnapshotReportPHState> = (
  state,
  action,
  dispatch,
) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "SET_REPORT_CONFIG": {
      memoizedSchema(SetReportConfigInputSchema).parse(action.input);

      snapshotReportConfigurationOperations.setReportConfigOperation(
        state.global,
        action as SetReportConfigAction,
        dispatch,
      );

      break;
    }

    case "SET_ACCOUNTS_DOCUMENT": {
      memoizedSchema(SetAccountsDocumentInputSchema).parse(action.input);

      snapshotReportConfigurationOperations.setAccountsDocumentOperation(
        state.global,
        action as SetAccountsDocumentAction,
        dispatch,
      );

      break;
    }

    case "SET_PERIOD": {
      memoizedSchema(SetPeriodInputSchema).parse(action.input);

      snapshotReportConfigurationOperations.setPeriodOperation(
        state.global,
        action as SetPeriodAction,
        dispatch,
      );

      break;
    }

    case "ADD_OWNER_ID": {
      memoizedSchema(AddOwnerIdInputSchema).parse(action.input);

      snapshotReportConfigurationOperations.addOwnerIdOperation(
        state.global,
        action as AddOwnerIdAction,
        dispatch,
      );

      break;
    }

    case "SET_PERIOD_START": {
      memoizedSchema(SetPeriodStartInputSchema).parse(action.input);

      snapshotReportConfigurationOperations.setPeriodStartOperation(
        state.global,
        action as SetPeriodStartAction,
        dispatch,
      );

      break;
    }

    case "SET_PERIOD_END": {
      memoizedSchema(SetPeriodEndInputSchema).parse(action.input);

      snapshotReportConfigurationOperations.setPeriodEndOperation(
        state.global,
        action as SetPeriodEndAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_OWNER_ID": {
      memoizedSchema(RemoveOwnerIdInputSchema).parse(action.input);

      snapshotReportConfigurationOperations.removeOwnerIdOperation(
        state.global,
        action as RemoveOwnerIdAction,
        dispatch,
      );

      break;
    }

    case "ADD_SNAPSHOT_ACCOUNT": {
      memoizedSchema(AddSnapshotAccountInputSchema).parse(action.input);

      snapshotReportAccountsOperations.addSnapshotAccountOperation(
        state.global,
        action as AddSnapshotAccountAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_SNAPSHOT_ACCOUNT_TYPE": {
      memoizedSchema(UpdateSnapshotAccountTypeInputSchema).parse(action.input);

      snapshotReportAccountsOperations.updateSnapshotAccountTypeOperation(
        state.global,
        action as UpdateSnapshotAccountTypeAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_SNAPSHOT_ACCOUNT": {
      memoizedSchema(RemoveSnapshotAccountInputSchema).parse(action.input);

      snapshotReportAccountsOperations.removeSnapshotAccountOperation(
        state.global,
        action as RemoveSnapshotAccountAction,
        dispatch,
      );

      break;
    }

    case "SET_STARTING_BALANCE": {
      memoizedSchema(SetStartingBalanceInputSchema).parse(action.input);

      snapshotReportBalancesOperations.setStartingBalanceOperation(
        state.global,
        action as SetStartingBalanceAction,
        dispatch,
      );

      break;
    }

    case "SET_ENDING_BALANCE": {
      memoizedSchema(SetEndingBalanceInputSchema).parse(action.input);

      snapshotReportBalancesOperations.setEndingBalanceOperation(
        state.global,
        action as SetEndingBalanceAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_STARTING_BALANCE": {
      memoizedSchema(RemoveStartingBalanceInputSchema).parse(action.input);

      snapshotReportBalancesOperations.removeStartingBalanceOperation(
        state.global,
        action as RemoveStartingBalanceAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_ENDING_BALANCE": {
      memoizedSchema(RemoveEndingBalanceInputSchema).parse(action.input);

      snapshotReportBalancesOperations.removeEndingBalanceOperation(
        state.global,
        action as RemoveEndingBalanceAction,
        dispatch,
      );

      break;
    }

    case "ADD_TRANSACTION": {
      memoizedSchema(AddTransactionInputSchema).parse(action.input);

      snapshotReportTransactionsOperations.addTransactionOperation(
        state.global,
        action as AddTransactionAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_TRANSACTION": {
      memoizedSchema(RemoveTransactionInputSchema).parse(action.input);

      snapshotReportTransactionsOperations.removeTransactionOperation(
        state.global,
        action as RemoveTransactionAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_TRANSACTION_FLOW_TYPE": {
      memoizedSchema(UpdateTransactionFlowTypeInputSchema).parse(action.input);

      snapshotReportTransactionsOperations.updateTransactionFlowTypeOperation(
        state.global,
        action as UpdateTransactionFlowTypeAction,
        dispatch,
      );

      break;
    }

    case "RECALCULATE_FLOW_TYPES": {
      memoizedSchema(RecalculateFlowTypesInputSchema).parse(action.input);

      snapshotReportTransactionsOperations.recalculateFlowTypesOperation(
        state.global,
        action as RecalculateFlowTypesAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<SnapshotReportPHState> =
  createReducer(stateReducer);
