import { generateMock } from "document-model/mock";
import {
  addResponse,
  AddResponseInputSchema,
  deleteResponse,
  DeleteResponseInputSchema,
  isSurveyDocument,
  reducer,
  utils,
} from "document-models/survey/v1";
import { describe, expect, it } from "vitest";

describe("ResponsesOperations", () => {
  it("should handle addResponse operation", () => {
    const document = utils.createDocument();
    const input = generateMock(AddResponseInputSchema(), {
      submittedAt: "2024-01-01T00:00:00.000Z",
    });

    const updatedDocument = reducer(document, addResponse(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "ADD_RESPONSE",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle deleteResponse operation", () => {
    const document = utils.createDocument();
    const input = generateMock(DeleteResponseInputSchema());

    const updatedDocument = reducer(document, deleteResponse(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "DELETE_RESPONSE",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });
});
