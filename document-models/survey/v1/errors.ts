/**
 * The operation errors of version 1 of powerhouse-ops/survey.
 * Each operation lists the errors it throws.
 */
import { ph } from "document-model";

export const SectionNotFoundError = ph.error("SectionNotFoundError", {
  code: "SECTION_NOT_FOUND",
  description: "The referenced section does not exist.",
});

export const QuestionNotFoundError = ph.error("QuestionNotFoundError", {
  code: "QUESTION_NOT_FOUND",
  description: "The referenced question does not exist.",
});

export const CannotPublishTemplateError = ph.error(
  "CannotPublishTemplateError",
  {
    code: "CANNOT_PUBLISH_TEMPLATE",
    description:
      "A survey marked as a template cannot be published or reopened.",
  },
);

export const SurveyNotOpenError = ph.error("SurveyNotOpenError", {
  code: "SURVEY_NOT_OPEN",
  description: "The survey is not currently accepting responses.",
});

export const UnknownQuestionError = ph.error("UnknownQuestionError", {
  code: "UNKNOWN_QUESTION",
  description:
    "A submitted answer references a question that does not exist in the survey.",
});

export const ResponseNotFoundError = ph.error("ResponseNotFoundError", {
  code: "RESPONSE_NOT_FOUND",
  description: "The referenced response does not exist.",
});

export const DuplicateResponseError = ph.error("DuplicateResponseError", {
  code: "DUPLICATE_RESPONSE",
  description: "A response with this id was already added.",
});
