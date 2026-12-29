import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { TimesheetPHState } from "document-models/timesheet/v1";
import type {
  AddEntryAction,
  DeleteEntryAction,
  DiscardTimerAction,
  SetOwnerAction,
  StartTimerAction,
  StopTimerAction,
  UpdateEntryAction,
} from "./tracking/actions.js";

import { timesheetTrackingOperations } from "../src/reducers/tracking.js";

import {
  AddEntryInputSchema,
  DeleteEntryInputSchema,
  DiscardTimerInputSchema,
  SetOwnerInputSchema,
  StartTimerInputSchema,
  StopTimerInputSchema,
  UpdateEntryInputSchema,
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

const stateReducer: StateReducer<TimesheetPHState> = (
  state,
  action,
  dispatch,
) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "SET_OWNER": {
      memoizedSchema(SetOwnerInputSchema).parse(action.input);

      timesheetTrackingOperations.setOwnerOperation(
        state.global,
        action as SetOwnerAction,
        dispatch,
      );

      break;
    }

    case "START_TIMER": {
      memoizedSchema(StartTimerInputSchema).parse(action.input);

      timesheetTrackingOperations.startTimerOperation(
        state.global,
        action as StartTimerAction,
        dispatch,
      );

      break;
    }

    case "STOP_TIMER": {
      memoizedSchema(StopTimerInputSchema).parse(action.input);

      timesheetTrackingOperations.stopTimerOperation(
        state.global,
        action as StopTimerAction,
        dispatch,
      );

      break;
    }

    case "DISCARD_TIMER": {
      memoizedSchema(DiscardTimerInputSchema).parse(action.input);

      timesheetTrackingOperations.discardTimerOperation(
        state.global,
        action as DiscardTimerAction,
        dispatch,
      );

      break;
    }

    case "ADD_ENTRY": {
      memoizedSchema(AddEntryInputSchema).parse(action.input);

      timesheetTrackingOperations.addEntryOperation(
        state.global,
        action as AddEntryAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_ENTRY": {
      memoizedSchema(UpdateEntryInputSchema).parse(action.input);

      timesheetTrackingOperations.updateEntryOperation(
        state.global,
        action as UpdateEntryAction,
        dispatch,
      );

      break;
    }

    case "DELETE_ENTRY": {
      memoizedSchema(DeleteEntryInputSchema).parse(action.input);

      timesheetTrackingOperations.deleteEntryOperation(
        state.global,
        action as DeleteEntryAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<TimesheetPHState> = createReducer(stateReducer);
