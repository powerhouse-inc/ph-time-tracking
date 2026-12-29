import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { ContentPHState } from "document-models/content/v1";
import type {
  AddAssetLinkAction,
  RemoveAssetLinkAction,
  SetBriefAction,
  SetCampaignAction,
  SetChannelsAction,
  SetDraftUrlAction,
  SetFormatAction,
  SetTargetDateAction,
  SetTitleAction,
  UpdateAssetLinkAction,
} from "./definition/actions.js";
import type {
  AdvanceStageAction,
  AssignOwnerAction,
  KillAction,
  ParkAction,
  PublishAction,
  ResumeAction,
} from "./lifecycle/actions.js";

import { contentDefinitionOperations } from "../src/reducers/definition.js";
import { contentLifecycleOperations } from "../src/reducers/lifecycle.js";

import {
  AddAssetLinkInputSchema,
  AdvanceStageInputSchema,
  AssignOwnerInputSchema,
  KillInputSchema,
  ParkInputSchema,
  PublishInputSchema,
  RemoveAssetLinkInputSchema,
  ResumeInputSchema,
  SetBriefInputSchema,
  SetCampaignInputSchema,
  SetChannelsInputSchema,
  SetDraftUrlInputSchema,
  SetFormatInputSchema,
  SetTargetDateInputSchema,
  SetTitleInputSchema,
  UpdateAssetLinkInputSchema,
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

const stateReducer: StateReducer<ContentPHState> = (
  state,
  action,
  dispatch,
) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "SET_TITLE": {
      memoizedSchema(SetTitleInputSchema).parse(action.input);

      contentDefinitionOperations.setTitleOperation(
        state.global,
        action as SetTitleAction,
        dispatch,
      );

      break;
    }

    case "SET_BRIEF": {
      memoizedSchema(SetBriefInputSchema).parse(action.input);

      contentDefinitionOperations.setBriefOperation(
        state.global,
        action as SetBriefAction,
        dispatch,
      );

      break;
    }

    case "SET_FORMAT": {
      memoizedSchema(SetFormatInputSchema).parse(action.input);

      contentDefinitionOperations.setFormatOperation(
        state.global,
        action as SetFormatAction,
        dispatch,
      );

      break;
    }

    case "SET_CHANNELS": {
      memoizedSchema(SetChannelsInputSchema).parse(action.input);

      contentDefinitionOperations.setChannelsOperation(
        state.global,
        action as SetChannelsAction,
        dispatch,
      );

      break;
    }

    case "SET_TARGET_DATE": {
      memoizedSchema(SetTargetDateInputSchema).parse(action.input);

      contentDefinitionOperations.setTargetDateOperation(
        state.global,
        action as SetTargetDateAction,
        dispatch,
      );

      break;
    }

    case "SET_DRAFT_URL": {
      memoizedSchema(SetDraftUrlInputSchema).parse(action.input);

      contentDefinitionOperations.setDraftUrlOperation(
        state.global,
        action as SetDraftUrlAction,
        dispatch,
      );

      break;
    }

    case "SET_CAMPAIGN": {
      memoizedSchema(SetCampaignInputSchema).parse(action.input);

      contentDefinitionOperations.setCampaignOperation(
        state.global,
        action as SetCampaignAction,
        dispatch,
      );

      break;
    }

    case "ADD_ASSET_LINK": {
      memoizedSchema(AddAssetLinkInputSchema).parse(action.input);

      contentDefinitionOperations.addAssetLinkOperation(
        state.global,
        action as AddAssetLinkAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_ASSET_LINK": {
      memoizedSchema(UpdateAssetLinkInputSchema).parse(action.input);

      contentDefinitionOperations.updateAssetLinkOperation(
        state.global,
        action as UpdateAssetLinkAction,
        dispatch,
      );

      break;
    }

    case "REMOVE_ASSET_LINK": {
      memoizedSchema(RemoveAssetLinkInputSchema).parse(action.input);

      contentDefinitionOperations.removeAssetLinkOperation(
        state.global,
        action as RemoveAssetLinkAction,
        dispatch,
      );

      break;
    }

    case "ASSIGN_OWNER": {
      memoizedSchema(AssignOwnerInputSchema).parse(action.input);

      contentLifecycleOperations.assignOwnerOperation(
        state.global,
        action as AssignOwnerAction,
        dispatch,
      );

      break;
    }

    case "ADVANCE_STAGE": {
      memoizedSchema(AdvanceStageInputSchema).parse(action.input);

      contentLifecycleOperations.advanceStageOperation(
        state.global,
        action as AdvanceStageAction,
        dispatch,
      );

      break;
    }

    case "PUBLISH": {
      memoizedSchema(PublishInputSchema).parse(action.input);

      contentLifecycleOperations.publishOperation(
        state.global,
        action as PublishAction,
        dispatch,
      );

      break;
    }

    case "PARK": {
      memoizedSchema(ParkInputSchema).parse(action.input);

      contentLifecycleOperations.parkOperation(
        state.global,
        action as ParkAction,
        dispatch,
      );

      break;
    }

    case "KILL": {
      memoizedSchema(KillInputSchema).parse(action.input);

      contentLifecycleOperations.killOperation(
        state.global,
        action as KillAction,
        dispatch,
      );

      break;
    }

    case "RESUME": {
      memoizedSchema(ResumeInputSchema).parse(action.input);

      contentLifecycleOperations.resumeOperation(
        state.global,
        action as ResumeAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<ContentPHState> = createReducer(stateReducer);
