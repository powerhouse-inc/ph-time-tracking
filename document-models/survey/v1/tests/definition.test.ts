import { generateMock } from "document-model/mock";
import {
  addQuestion,
  AddQuestionInputSchema,
  addSection,
  AddSectionInputSchema,
  deleteQuestion,
  DeleteQuestionInputSchema,
  deleteSection,
  DeleteSectionInputSchema,
  isSurveyDocument,
  moveQuestion,
  MoveQuestionInputSchema,
  reducer,
  reorderQuestions,
  ReorderQuestionsInputSchema,
  reorderSections,
  ReorderSectionsInputSchema,
  setDescription,
  SetDescriptionInputSchema,
  setRecipient,
  SetRecipientInputSchema,
  setSurveyKind,
  SetSurveyKindInputSchema,
  setTitle,
  SetTitleInputSchema,
  updateQuestion,
  UpdateQuestionInputSchema,
  updateSection,
  UpdateSectionInputSchema,
  utils,
} from "document-models/survey/v1";
import { describe, expect, it } from "vitest";

describe("DefinitionOperations", () => {
  it("should handle setTitle operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetTitleInputSchema());

    const updatedDocument = reducer(document, setTitle(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe("SET_TITLE");
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setDescription operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetDescriptionInputSchema());

    const updatedDocument = reducer(document, setDescription(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "SET_DESCRIPTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setSurveyKind operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetSurveyKindInputSchema());

    const updatedDocument = reducer(document, setSurveyKind(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "SET_SURVEY_KIND",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setRecipient operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetRecipientInputSchema());

    const updatedDocument = reducer(document, setRecipient(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "SET_RECIPIENT",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle addSection operation", () => {
    const document = utils.createDocument();
    const input = generateMock(AddSectionInputSchema());

    const updatedDocument = reducer(document, addSection(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "ADD_SECTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle updateSection operation", () => {
    const document = utils.createDocument();
    const input = generateMock(UpdateSectionInputSchema());

    const updatedDocument = reducer(document, updateSection(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "UPDATE_SECTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle deleteSection operation", () => {
    const document = utils.createDocument();
    const input = generateMock(DeleteSectionInputSchema());

    const updatedDocument = reducer(document, deleteSection(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "DELETE_SECTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle reorderSections operation", () => {
    const document = utils.createDocument();
    const input = generateMock(ReorderSectionsInputSchema());

    const updatedDocument = reducer(document, reorderSections(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "REORDER_SECTIONS",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle addQuestion operation", () => {
    const document = utils.createDocument();
    const input = generateMock(AddQuestionInputSchema());

    const updatedDocument = reducer(document, addQuestion(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "ADD_QUESTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle updateQuestion operation", () => {
    const document = utils.createDocument();
    const input = generateMock(UpdateQuestionInputSchema());

    const updatedDocument = reducer(document, updateQuestion(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "UPDATE_QUESTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle deleteQuestion operation", () => {
    const document = utils.createDocument();
    const input = generateMock(DeleteQuestionInputSchema());

    const updatedDocument = reducer(document, deleteQuestion(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "DELETE_QUESTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle moveQuestion operation", () => {
    const document = utils.createDocument();
    const input = generateMock(MoveQuestionInputSchema());

    const updatedDocument = reducer(document, moveQuestion(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "MOVE_QUESTION",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle reorderQuestions operation", () => {
    const document = utils.createDocument();
    const input = generateMock(ReorderQuestionsInputSchema());

    const updatedDocument = reducer(document, reorderQuestions(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "REORDER_QUESTIONS",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });
});
