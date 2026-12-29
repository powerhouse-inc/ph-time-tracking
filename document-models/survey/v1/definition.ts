/**
 * Version 1 of the Survey document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const SurveyKind = ph.enum("SurveyKind", {
  values: ["SURVEY", "TEMPLATE"],
});

export const SurveyStatus = ph.enum("SurveyStatus", {
  values: ["DRAFT", "OPEN", "CLOSED"],
});

export const QuestionType = ph.enum("QuestionType", {
  values: [
    "SHORT_TEXT",
    "LONG_TEXT",
    "SINGLE_SELECT",
    "MULTI_SELECT",
    "RATING",
    "GRID",
  ],
});

export const GridColumnType = ph.enum("GridColumnType", {
  values: ["TEXT", "SELECT"],
});

export const QuestionOption = ph.object("QuestionOption", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String({ required: true }),
  },
});

export const RatingScale = ph.object("RatingScale", {
  fields: {
    min: ph.Int({ required: true }),
    max: ph.Int({ required: true }),
    minLabel: ph.String(),
    maxLabel: ph.String(),
  },
});

export const GridColumn = ph.object("GridColumn", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String({ required: true }),
    type: ph.ref(GridColumnType, { required: true }),
    options: ph.list(ph.ref(QuestionOption, { required: true }), {
      required: true,
    }),
  },
});

export const SurveySection = ph.object("SurveySection", {
  fields: {
    id: ph.OID({ required: true }),
    title: ph.String({ required: true }),
    description: ph.String(),
  },
});

export const SurveyQuestion = ph.object("SurveyQuestion", {
  fields: {
    id: ph.OID({ required: true }),
    sectionId: ph.OID({ required: true }),
    type: ph.ref(QuestionType, { required: true }),
    title: ph.String({ required: true }),
    helpText: ph.String(),
    required: ph.Boolean({ required: true }),
    options: ph.list(ph.ref(QuestionOption, { required: true }), {
      required: true,
    }),
    ratingScale: ph.ref(RatingScale),
    columns: ph.list(ph.ref(GridColumn, { required: true }), {
      required: true,
    }),
  },
});

export const GridCell = ph.object("GridCell", {
  fields: {
    columnId: ph.OID({ required: true }),
    text: ph.String(),
    optionId: ph.OID(),
  },
});

export const GridRow = ph.object("GridRow", {
  fields: {
    cells: ph.list(ph.ref(GridCell, { required: true }), { required: true }),
  },
});

export const Answer = ph.object("Answer", {
  fields: {
    questionId: ph.OID({ required: true }),
    text: ph.String(),
    optionIds: ph.list(ph.OID({ required: true }), { required: true }),
    rating: ph.Int(),
    rows: ph.list(ph.ref(GridRow, { required: true }), { required: true }),
  },
});

export const SurveyResponse = ph.object("SurveyResponse", {
  fields: {
    id: ph.OID({ required: true }),
    submittedAt: ph.DateTime({ required: true }),
    answers: ph.list(ph.ref(Answer, { required: true }), { required: true }),
  },
});

export const SurveyState = ph.object("SurveyState", {
  fields: {
    title: ph.String({ required: true }),
    description: ph.String(),
    kind: ph.ref(SurveyKind, { required: true }),
    status: ph.ref(SurveyStatus, { required: true }),
    shareToken: ph.String(),
    clientId: ph.PHID(),
    clientName: ph.String(),
    sections: ph.list(ph.ref(SurveySection, { required: true }), {
      required: true,
    }),
    questions: ph.list(ph.ref(SurveyQuestion, { required: true }), {
      required: true,
    }),
    responses: ph.list(ph.ref(SurveyResponse, { required: true }), {
      required: true,
    }),
    createdAt: ph.DateTime(),
    publishedAt: ph.DateTime(),
    closedAt: ph.DateTime(),
  },
});

export const SetTitleInput = ph.input("SetTitleInput", {
  fields: { title: ph.String({ required: true }) },
});

export const SetDescriptionInput = ph.input("SetDescriptionInput", {
  fields: { description: ph.String() },
});

export const SetSurveyKindInput = ph.input("SetSurveyKindInput", {
  fields: { kind: ph.ref(SurveyKind, { required: true }) },
});

export const SetRecipientInput = ph.input("SetRecipientInput", {
  fields: { clientId: ph.PHID(), clientName: ph.String() },
});

export const AddSectionInput = ph.input("AddSectionInput", {
  fields: {
    id: ph.OID({ required: true }),
    title: ph.String({ required: true }),
    description: ph.String(),
  },
});

export const UpdateSectionInput = ph.input("UpdateSectionInput", {
  fields: {
    id: ph.OID({ required: true }),
    title: ph.String(),
    description: ph.String(),
  },
});

export const DeleteSectionInput = ph.input("DeleteSectionInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const ReorderSectionsInput = ph.input("ReorderSectionsInput", {
  fields: { order: ph.list(ph.OID({ required: true }), { required: true }) },
});

export const AddQuestionOptionInput = ph.input("AddQuestionOptionInput", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String({ required: true }),
  },
});

export const AddQuestionRatingScaleInput = ph.input(
  "AddQuestionRatingScaleInput",
  {
    fields: {
      min: ph.Int({ required: true }),
      max: ph.Int({ required: true }),
      minLabel: ph.String(),
      maxLabel: ph.String(),
    },
  },
);

export const AddQuestionColumnInput = ph.input("AddQuestionColumnInput", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String({ required: true }),
    type: ph.ref(GridColumnType, { required: true }),
    options: ph.list(ph.ref(AddQuestionOptionInput, { required: true })),
  },
});

export const AddQuestionInput = ph.input("AddQuestionInput", {
  fields: {
    id: ph.OID({ required: true }),
    sectionId: ph.OID({ required: true }),
    type: ph.ref(QuestionType, { required: true }),
    title: ph.String({ required: true }),
    helpText: ph.String(),
    required: ph.Boolean(),
    options: ph.list(ph.ref(AddQuestionOptionInput, { required: true })),
    ratingScale: ph.ref(AddQuestionRatingScaleInput),
    columns: ph.list(ph.ref(AddQuestionColumnInput, { required: true })),
  },
});

export const UpdateQuestionOptionInput = ph.input("UpdateQuestionOptionInput", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String({ required: true }),
  },
});

export const UpdateQuestionRatingScaleInput = ph.input(
  "UpdateQuestionRatingScaleInput",
  {
    fields: {
      min: ph.Int({ required: true }),
      max: ph.Int({ required: true }),
      minLabel: ph.String(),
      maxLabel: ph.String(),
    },
  },
);

export const UpdateQuestionColumnInput = ph.input("UpdateQuestionColumnInput", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String({ required: true }),
    type: ph.ref(GridColumnType, { required: true }),
    options: ph.list(ph.ref(UpdateQuestionOptionInput, { required: true })),
  },
});

export const UpdateQuestionInput = ph.input("UpdateQuestionInput", {
  fields: {
    id: ph.OID({ required: true }),
    type: ph.ref(QuestionType, { required: true }),
    title: ph.String({ required: true }),
    helpText: ph.String(),
    required: ph.Boolean(),
    options: ph.list(ph.ref(UpdateQuestionOptionInput, { required: true })),
    ratingScale: ph.ref(UpdateQuestionRatingScaleInput),
    columns: ph.list(ph.ref(UpdateQuestionColumnInput, { required: true })),
  },
});

export const DeleteQuestionInput = ph.input("DeleteQuestionInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const MoveQuestionInput = ph.input("MoveQuestionInput", {
  fields: {
    id: ph.OID({ required: true }),
    sectionId: ph.OID({ required: true }),
  },
});

export const ReorderQuestionsInput = ph.input("ReorderQuestionsInput", {
  fields: { order: ph.list(ph.OID({ required: true }), { required: true }) },
});

export const PublishSurveyInput = ph.input("PublishSurveyInput", {
  fields: {
    shareToken: ph.String({ required: true }),
    publishedAt: ph.DateTime({ required: true }),
  },
});

export const CloseSurveyInput = ph.input("CloseSurveyInput", {
  fields: { closedAt: ph.DateTime({ required: true }) },
});

export const ReopenSurveyInput = ph.input("ReopenSurveyInput", {
  fields: { _: ph.Boolean() },
});

export const RegenerateShareTokenInput = ph.input("RegenerateShareTokenInput", {
  fields: { shareToken: ph.String({ required: true }) },
});

export const AddResponseCellInput = ph.input("AddResponseCellInput", {
  fields: {
    columnId: ph.OID({ required: true }),
    text: ph.String(),
    optionId: ph.OID(),
  },
});

export const AddResponseRowInput = ph.input("AddResponseRowInput", {
  fields: {
    cells: ph.list(ph.ref(AddResponseCellInput, { required: true }), {
      required: true,
    }),
  },
});

export const AddResponseAnswerInput = ph.input("AddResponseAnswerInput", {
  fields: {
    questionId: ph.OID({ required: true }),
    text: ph.String(),
    optionIds: ph.list(ph.OID({ required: true })),
    rating: ph.Int(),
    rows: ph.list(ph.ref(AddResponseRowInput, { required: true })),
  },
});

export const AddResponseInput = ph.input("AddResponseInput", {
  fields: {
    id: ph.OID({ required: true }),
    submittedAt: ph.DateTime({ required: true }),
    answers: ph.list(ph.ref(AddResponseAnswerInput, { required: true }), {
      required: true,
    }),
  },
});

export const DeleteResponseInput = ph.input("DeleteResponseInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const surveyModel = defineDocumentModel({
  id: "powerhouse-ops/survey",
  name: "Survey",
  description:
    "Generic survey / questionnaire: sections, typed questions, reusable templates, a public share link for anonymous responses, and response analytics.",
  extension: "svy",
  version: 1,
  author: { name: "Powerhouse", website: "https://powerhouse.inc" },

  scopes: {
    global: {
      schema: SurveyState,
      initialValue: {
        title: "",
        description: null,
        kind: "SURVEY",
        status: "DRAFT",
        shareToken: null,
        clientId: null,
        clientName: null,
        sections: [],
        questions: [],
        responses: [],
        createdAt: null,
        publishedAt: null,
        closedAt: null,
      },
    },
  },
});
