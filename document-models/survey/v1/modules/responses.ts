/**
 * The Survey responses operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddResponseInput,
  DeleteResponseInput,
  surveyModel,
} from "../definition.js";
import {
  DuplicateResponseError,
  ResponseNotFoundError,
  SurveyNotOpenError,
  UnknownQuestionError,
} from "../errors.js";

export const surveyResponses = surveyModel.module("responses", {
  description: "Append and remove survey responses.",
  operations: (scopes) => ({
    addResponse: scopes.global({
      description:
        "Append a submitted response (only while the survey is OPEN).",
      input: AddResponseInput,
      errors: [
        SurveyNotOpenError,
        UnknownQuestionError,
        DuplicateResponseError,
      ],
      reduce(state, _input, { action }) {
        if (state.status !== "OPEN") {
          throw new SurveyNotOpenError("Survey is not accepting responses");
        }
        if (state.responses.some((r) => r.id === action.input.id)) {
          throw new DuplicateResponseError(
            `Response ${action.input.id} was already added`,
          );
        }
        const known = new Set(state.questions.map((q) => q.id));
        for (const answer of action.input.answers) {
          if (!known.has(answer.questionId)) {
            throw new UnknownQuestionError(
              `Question ${answer.questionId} not found`,
            );
          }
        }
        state.responses.push({
          id: action.input.id,
          submittedAt: action.input.submittedAt,
          answers: action.input.answers.map((answer) => ({
            questionId: answer.questionId,
            text: answer.text || null,
            optionIds: answer.optionIds ?? [],
            rating: answer.rating ?? null,
            rows: (answer.rows ?? []).map((row) => ({
              cells: row.cells.map((cell) => ({
                columnId: cell.columnId,
                text: cell.text || null,
                optionId: cell.optionId || null,
              })),
            })),
          })),
        });
      },
    }),
    deleteResponse: scopes.global({
      description: "Remove a response (e.g. spam).",
      input: DeleteResponseInput,
      errors: [ResponseNotFoundError],
      reduce(state, _input, { action }) {
        const index = state.responses.findIndex(
          (r) => r.id === action.input.id,
        );
        if (index === -1) {
          throw new ResponseNotFoundError(
            `Response ${action.input.id} not found`,
          );
        }
        state.responses.splice(index, 1);
      },
    }),
  }),
});
