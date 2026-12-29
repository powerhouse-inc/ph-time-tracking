import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { LeadFunnelPHState } from "document-models/lead-funnel/v1";
import type {
  AddActivityAction,
  DeleteActivityAction,
} from "./activities/actions.js";
import type { SetFunnelNameAction } from "./funnel/actions.js";
import type {
  AddLeadAction,
  DeleteLeadAction,
  MoveLeadAction,
  ReorderLeadAction,
  UpdateLeadAction,
} from "./leads/actions.js";
import type { AddTagAction, RemoveTagAction } from "./tags/actions.js";

import { leadFunnelActivitiesOperations } from "../src/reducers/activities.js";
import { leadFunnelFunnelOperations } from "../src/reducers/funnel.js";
import { leadFunnelLeadsOperations } from "../src/reducers/leads.js";
import { leadFunnelTagsOperations } from "../src/reducers/tags.js";

import {
  AddActivityInputSchema,
  AddLeadInputSchema,
  AddTagInputSchema,
  DeleteActivityInputSchema,
  DeleteLeadInputSchema,
  MoveLeadInputSchema,
  RemoveTagInputSchema,
  ReorderLeadInputSchema,
  SetFunnelNameInputSchema,
  UpdateLeadInputSchema,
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

const stateReducer: StateReducer<LeadFunnelPHState> = (
  state,
  action,
  dispatch,
) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "SET_FUNNEL_NAME": {
      memoizedSchema(SetFunnelNameInputSchema).parse(action.input);

      leadFunnelFunnelOperations.setFunnelNameOperation(
        state.global,
        action as SetFunnelNameAction,
        dispatch,
      );

      break;
    }

    case "ADD_LEAD": {
      memoizedSchema(AddLeadInputSchema).parse(action.input);

      leadFunnelLeadsOperations.addLeadOperation(
        state.global,
        action as AddLeadAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_LEAD": {
      memoizedSchema(UpdateLeadInputSchema).parse(action.input);

      leadFunnelLeadsOperations.updateLeadOperation(
        state.global,
        action as UpdateLeadAction,
        dispatch,
      );

      break;
    }

    case "MOVE_LEAD": {
      memoizedSchema(MoveLeadInputSchema).parse(action.input);

      leadFunnelLeadsOperations.moveLeadOperation(
        state.global,
        action as MoveLeadAction,
        dispatch,
      );

      break;
    }

    case "REORDER_LEAD": {
      memoizedSchema(ReorderLeadInputSchema).parse(action.input);

      leadFunnelLeadsOperations.reorderLeadOperation(
        state.global,
        action as ReorderLeadAction,
        dispatch,
      );

      break;
    }

    case "DELETE_LEAD": {
      memoizedSchema(DeleteLeadInputSchema).parse(action.input);

      leadFunnelLeadsOperations.deleteLeadOperation(
        state.global,
        action as DeleteLeadAction,
        dispatch,
      );

      break;
    }

    case "ADD_ACTIVITY": {
      memoizedSchema(AddActivityInputSchema).parse(action.input);

      leadFunnelActivitiesOperations.addActivityOperation(
        state.global,
        action as AddActivityAction,
        dispatch,
      );

      break;
    }

    case "DELETE_ACTIVITY": {
      memoizedSchema(DeleteActivityInputSchema).parse(action.input);

      leadFunnelActivitiesOperations.deleteActivityOperation(
        state.global,
        action as DeleteActivityAction,
        dispatch,
      );

      break;
    }

    case "ADD_TAG": {
      memoizedSchema(AddTagInputSchema).parse(action.input);

      leadFunnelTagsOperations.addTagOperation(
        state.global,
        action as AddTagAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_TAG": {
      memoizedSchema(RemoveTagInputSchema).parse(action.input);

      leadFunnelTagsOperations.removeTagOperation(
        state.global,
        action as RemoveTagAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<LeadFunnelPHState> = createReducer(stateReducer);
