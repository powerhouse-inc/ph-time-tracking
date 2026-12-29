import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { SurveyPHState } from "document-models/survey/v1";
import type {
  AddQuestionAction,
  AddSectionAction,
  DeleteQuestionAction,
  DeleteSectionAction,
  MoveQuestionAction,
  ReorderQuestionsAction,
  ReorderSectionsAction,
  SetDescriptionAction,
  SetRecipientAction,
  SetSurveyKindAction,
  SetTitleAction,
  UpdateQuestionAction,
  UpdateSectionAction,
} from "./definition/actions.js";
import type {
  CloseSurveyAction,
  PublishSurveyAction,
  RegenerateShareTokenAction,
  ReopenSurveyAction,
} from "./publishing/actions.js";
import type {
  AddResponseAction,
  DeleteResponseAction,
} from "./responses/actions.js";

import { surveyDefinitionOperations } from "../src/reducers/definition.js";
import { surveyPublishingOperations } from "../src/reducers/publishing.js";
import { surveyResponsesOperations } from "../src/reducers/responses.js";

import {
  AddQuestionInputSchema,
  AddResponseInputSchema,
  AddSectionInputSchema,
  CloseSurveyInputSchema,
  DeleteQuestionInputSchema,
  DeleteResponseInputSchema,
  DeleteSectionInputSchema,
  MoveQuestionInputSchema,
  PublishSurveyInputSchema,
  RegenerateShareTokenInputSchema,
  ReopenSurveyInputSchema,
  ReorderQuestionsInputSchema,
  ReorderSectionsInputSchema,
  SetDescriptionInputSchema,
  SetRecipientInputSchema,
  SetSurveyKindInputSchema,
  SetTitleInputSchema,
  UpdateQuestionInputSchema,
  UpdateSectionInputSchema,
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

const stateReducer: StateReducer<SurveyPHState> = (state, action, dispatch) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "SET_TITLE": {
      memoizedSchema(SetTitleInputSchema).parse(action.input);

      surveyDefinitionOperations.setTitleOperation(
        state.global,
        action as SetTitleAction,
        dispatch,
      );

      break;
    }

    case "SET_DESCRIPTION": {
      memoizedSchema(SetDescriptionInputSchema).parse(action.input);

      surveyDefinitionOperations.setDescriptionOperation(
        state.global,
        action as SetDescriptionAction,
        dispatch,
      );

      break;
    }

    case "SET_SURVEY_KIND": {
      memoizedSchema(SetSurveyKindInputSchema).parse(action.input);

      surveyDefinitionOperations.setSurveyKindOperation(
        state.global,
        action as SetSurveyKindAction,
        dispatch,
      );

      break;
    }

    case "SET_RECIPIENT": {
      memoizedSchema(SetRecipientInputSchema).parse(action.input);

      surveyDefinitionOperations.setRecipientOperation(
        state.global,
        action as SetRecipientAction,
        dispatch,
      );

      break;
    }

    case "ADD_SECTION": {
      memoizedSchema(AddSectionInputSchema).parse(action.input);

      surveyDefinitionOperations.addSectionOperation(
        state.global,
        action as AddSectionAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_SECTION": {
      memoizedSchema(UpdateSectionInputSchema).parse(action.input);

      surveyDefinitionOperations.updateSectionOperation(
        state.global,
        action as UpdateSectionAction,
        dispatch,
      );

      break;
    }

    case "DELETE_SECTION": {
      memoizedSchema(DeleteSectionInputSchema).parse(action.input);

      surveyDefinitionOperations.deleteSectionOperation(
        state.global,
        action as DeleteSectionAction,
        dispatch,
      );

      break;
    }

    case "REORDER_SECTIONS": {
      memoizedSchema(ReorderSectionsInputSchema).parse(action.input);

      surveyDefinitionOperations.reorderSectionsOperation(
        state.global,
        action as ReorderSectionsAction,
        dispatch,
      );

      break;
    }

    case "ADD_QUESTION": {
      memoizedSchema(AddQuestionInputSchema).parse(action.input);

      surveyDefinitionOperations.addQuestionOperation(
        state.global,
        action as AddQuestionAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_QUESTION": {
      memoizedSchema(UpdateQuestionInputSchema).parse(action.input);

      surveyDefinitionOperations.updateQuestionOperation(
        state.global,
        action as UpdateQuestionAction,
        dispatch,
      );

      break;
    }

    case "DELETE_QUESTION": {
      memoizedSchema(DeleteQuestionInputSchema).parse(action.input);

      surveyDefinitionOperations.deleteQuestionOperation(
        state.global,
        action as DeleteQuestionAction,
        dispatch,
      );

      break;
    }

    case "MOVE_QUESTION": {
      memoizedSchema(MoveQuestionInputSchema).parse(action.input);

      surveyDefinitionOperations.moveQuestionOperation(
        state.global,
        action as MoveQuestionAction,
        dispatch,
      );

      break;
    }

    case "REORDER_QUESTIONS": {
      memoizedSchema(ReorderQuestionsInputSchema).parse(action.input);

      surveyDefinitionOperations.reorderQuestionsOperation(
        state.global,
        action as ReorderQuestionsAction,
        dispatch,
      );

      break;
    }

    case "PUBLISH_SURVEY": {
      memoizedSchema(PublishSurveyInputSchema).parse(action.input);

      surveyPublishingOperations.publishSurveyOperation(
        state.global,
        action as PublishSurveyAction,
        dispatch,
      );

      break;
    }

    case "CLOSE_SURVEY": {
      memoizedSchema(CloseSurveyInputSchema).parse(action.input);

      surveyPublishingOperations.closeSurveyOperation(
        state.global,
        action as CloseSurveyAction,
        dispatch,
      );

      break;
    }

    case "REOPEN_SURVEY": {
      memoizedSchema(ReopenSurveyInputSchema).parse(action.input);

      surveyPublishingOperations.reopenSurveyOperation(
        state.global,
        action as ReopenSurveyAction,
        dispatch,
      );

      break;
    }

    case "REGENERATE_SHARE_TOKEN": {
      memoizedSchema(RegenerateShareTokenInputSchema).parse(action.input);

      surveyPublishingOperations.regenerateShareTokenOperation(
        state.global,
        action as RegenerateShareTokenAction,
        dispatch,
      );

      break;
    }

    case "ADD_RESPONSE": {
      memoizedSchema(AddResponseInputSchema).parse(action.input);

      surveyResponsesOperations.addResponseOperation(
        state.global,
        action as AddResponseAction,
        dispatch,
      );

      break;
    }

    case "DELETE_RESPONSE": {
      memoizedSchema(DeleteResponseInputSchema).parse(action.input);

      surveyResponsesOperations.deleteResponseOperation(
        state.global,
        action as DeleteResponseAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<SurveyPHState> = createReducer(stateReducer);
