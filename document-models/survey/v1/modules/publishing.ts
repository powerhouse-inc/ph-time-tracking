/**
 * The Survey publishing operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  CloseSurveyInput,
  PublishSurveyInput,
  RegenerateShareTokenInput,
  ReopenSurveyInput,
  surveyModel,
} from "../definition.js";
import { CannotPublishTemplateError } from "../errors.js";

export const surveyPublishing = surveyModel.module("publishing", {
  description: "Publish, close, reopen and manage the public share link.",
  operations: (scopes) => ({
    publishSurvey: scopes.global({
      description:
        "Publish the survey: open it for responses and store the share token.",
      input: PublishSurveyInput,
      errors: [CannotPublishTemplateError],
      reduce(state, _input, { action }) {
        if (state.kind === "TEMPLATE") {
          throw new CannotPublishTemplateError("Templates cannot be published");
        }
        state.status = "OPEN";
        state.shareToken = action.input.shareToken;
        state.publishedAt = action.input.publishedAt;
        state.closedAt = null;
      },
    }),
    closeSurvey: scopes.global({
      description: "Close the survey: stop accepting responses.",
      input: CloseSurveyInput,
      reduce(state, _input, { action }) {
        state.status = "CLOSED";
        state.closedAt = action.input.closedAt;
      },
    }),
    reopenSurvey: scopes.global({
      description: "Reopen a closed survey.",
      input: ReopenSurveyInput,
      errors: [CannotPublishTemplateError],
      reduce(state, _input, { action }) {
        if (state.kind === "TEMPLATE") {
          throw new CannotPublishTemplateError("Templates cannot be published");
        }
        state.status = "OPEN";
        state.closedAt = null;
      },
    }),
    regenerateShareToken: scopes.global({
      description: "Rotate the public share token (revokes the old link).",
      input: RegenerateShareTokenInput,
      reduce(state, _input, { action }) {
        state.shareToken = action.input.shareToken;
      },
    }),
  }),
});
