/**
 * The Survey definition operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddQuestionInput,
  AddSectionInput,
  DeleteQuestionInput,
  DeleteSectionInput,
  MoveQuestionInput,
  ReorderQuestionsInput,
  ReorderSectionsInput,
  SetDescriptionInput,
  SetRecipientInput,
  SetSurveyKindInput,
  SetTitleInput,
  surveyModel,
  UpdateQuestionInput,
  UpdateSectionInput,
} from "../definition.js";
import { QuestionNotFoundError, SectionNotFoundError } from "../errors.js";

export const surveyDefinition = surveyModel.module("definition", {
  description:
    "Build the survey: title, description, kind, recipient, sections and questions.",
  operations: (scopes) => ({
    setTitle: scopes.global({
      description: "Set the survey title.",
      input: SetTitleInput,
      reduce(state, _input, { action }) {
        state.title = action.input.title;
      },
    }),
    setDescription: scopes.global({
      description: "Set the survey description/intro text.",
      input: SetDescriptionInput,
      reduce(state, _input, { action }) {
        state.description = action.input.description || null;
      },
    }),
    setSurveyKind: scopes.global({
      description: "Mark the survey as a reusable TEMPLATE or a live SURVEY.",
      input: SetSurveyKindInput,
      reduce(state, _input, { action }) {
        state.kind = action.input.kind;
      },
    }),
    setRecipient: scopes.global({
      description: "Associate the survey with a client/lead (cached name).",
      input: SetRecipientInput,
      reduce(state, _input, { action }) {
        state.clientId = action.input.clientId || null;
        state.clientName = action.input.clientName || null;
      },
    }),
    addSection: scopes.global({
      description: "Add a section.",
      input: AddSectionInput,
      reduce(state, _input, { action }) {
        state.sections.push({
          id: action.input.id,
          title: action.input.title,
          description: action.input.description || null,
        });
      },
    }),
    updateSection: scopes.global({
      description: "Update a section title/description.",
      input: UpdateSectionInput,
      errors: [SectionNotFoundError],
      reduce(state, _input, { action }) {
        const section = state.sections.find((s) => s.id === action.input.id);
        if (!section) {
          throw new SectionNotFoundError(
            `Section ${action.input.id} not found`,
          );
        }
        if (action.input.title) {
          section.title = action.input.title;
        }
        if (typeof action.input.description === "string") {
          section.description = action.input.description || null;
        }
      },
    }),
    deleteSection: scopes.global({
      description: "Delete a section and its questions.",
      input: DeleteSectionInput,
      reduce(state, _input, { action }) {
        const index = state.sections.findIndex((s) => s.id === action.input.id);
        if (index === -1) {
          throw new SectionNotFoundError(
            `Section ${action.input.id} not found`,
          );
        }
        state.sections.splice(index, 1);
        state.questions = state.questions.filter(
          (q) => q.sectionId !== action.input.id,
        );
      },
    }),
    reorderSections: scopes.global({
      description: "Reorder sections by id.",
      input: ReorderSectionsInput,
      reduce(state, _input, { action }) {
        const byId = new Map(state.sections.map((s) => [s.id, s]));
        const reordered = [];
        for (const id of action.input.order) {
          const section = byId.get(id);
          if (!section) {
            throw new SectionNotFoundError(`Section ${id} not found`);
          }
          reordered.push(section);
          byId.delete(id);
        }
        for (const section of byId.values()) {
          reordered.push(section);
        }
        state.sections = reordered;
      },
    }),
    addQuestion: scopes.global({
      description: "Add a question to a section.",
      input: AddQuestionInput,
      reduce(state, _input, { action }) {
        if (!state.sections.some((s) => s.id === action.input.sectionId)) {
          throw new SectionNotFoundError(
            `Section ${action.input.sectionId} not found`,
          );
        }
        state.questions.push({
          id: action.input.id,
          sectionId: action.input.sectionId,
          type: action.input.type,
          title: action.input.title,
          helpText: action.input.helpText || null,
          required: action.input.required ?? false,
          options: (action.input.options ?? []).map((o) => ({
            id: o.id,
            label: o.label,
          })),
          ratingScale: action.input.ratingScale
            ? {
                min: action.input.ratingScale.min,
                max: action.input.ratingScale.max,
                minLabel: action.input.ratingScale.minLabel || null,
                maxLabel: action.input.ratingScale.maxLabel || null,
              }
            : null,
          columns: (action.input.columns ?? []).map((c) => ({
            id: c.id,
            label: c.label,
            type: c.type,
            options: (c.options ?? []).map((o) => ({
              id: o.id,
              label: o.label,
            })),
          })),
        });
      },
    }),
    updateQuestion: scopes.global({
      description:
        "Replace a question's type/title/config (id and section unchanged).",
      input: UpdateQuestionInput,
      errors: [QuestionNotFoundError],
      reduce(state, _input, { action }) {
        const question = state.questions.find((q) => q.id === action.input.id);
        if (!question) {
          throw new QuestionNotFoundError(
            `Question ${action.input.id} not found`,
          );
        }
        question.type = action.input.type;
        question.title = action.input.title;
        question.helpText = action.input.helpText || null;
        question.required = action.input.required ?? false;
        question.options = (action.input.options ?? []).map((o) => ({
          id: o.id,
          label: o.label,
        }));
        question.ratingScale = action.input.ratingScale
          ? {
              min: action.input.ratingScale.min,
              max: action.input.ratingScale.max,
              minLabel: action.input.ratingScale.minLabel || null,
              maxLabel: action.input.ratingScale.maxLabel || null,
            }
          : null;
        question.columns = (action.input.columns ?? []).map((c) => ({
          id: c.id,
          label: c.label,
          type: c.type,
          options: (c.options ?? []).map((o) => ({ id: o.id, label: o.label })),
        }));
      },
    }),
    deleteQuestion: scopes.global({
      description: "Delete a question.",
      input: DeleteQuestionInput,
      reduce(state, _input, { action }) {
        const index = state.questions.findIndex(
          (q) => q.id === action.input.id,
        );
        if (index === -1) {
          throw new QuestionNotFoundError(
            `Question ${action.input.id} not found`,
          );
        }
        state.questions.splice(index, 1);
      },
    }),
    moveQuestion: scopes.global({
      description: "Reassign a question to a different section.",
      input: MoveQuestionInput,
      reduce(state, _input, { action }) {
        const question = state.questions.find((q) => q.id === action.input.id);
        if (!question) {
          throw new QuestionNotFoundError(
            `Question ${action.input.id} not found`,
          );
        }
        if (!state.sections.some((s) => s.id === action.input.sectionId)) {
          throw new SectionNotFoundError(
            `Section ${action.input.sectionId} not found`,
          );
        }
        question.sectionId = action.input.sectionId;
      },
    }),
    reorderQuestions: scopes.global({
      description: "Reorder questions by id (flat order across sections).",
      input: ReorderQuestionsInput,
      reduce(state, _input, { action }) {
        const byId = new Map(state.questions.map((q) => [q.id, q]));
        const reordered = [];
        for (const id of action.input.order) {
          const question = byId.get(id);
          if (!question) {
            throw new QuestionNotFoundError(`Question ${id} not found`);
          }
          reordered.push(question);
          byId.delete(id);
        }
        for (const question of byId.values()) {
          reordered.push(question);
        }
        state.questions = reordered;
      },
    }),
  }),
});
