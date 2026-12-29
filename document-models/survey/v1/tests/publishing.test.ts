import { generateMock } from "document-model/mock";
import {
  closeSurvey,
  CloseSurveyInputSchema,
  isSurveyDocument,
  publishSurvey,
  PublishSurveyInputSchema,
  reducer,
  regenerateShareToken,
  RegenerateShareTokenInputSchema,
  reopenSurvey,
  ReopenSurveyInputSchema,
  utils,
} from "document-models/survey/v1";
import { describe, expect, it } from "vitest";

describe("PublishingOperations", () => {
  it("should handle publishSurvey operation", () => {
    const document = utils.createDocument();
    const input = generateMock(PublishSurveyInputSchema(), {
      publishedAt: "2024-01-01T00:00:00.000Z",
    });

    const updatedDocument = reducer(document, publishSurvey(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "PUBLISH_SURVEY",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle closeSurvey operation", () => {
    const document = utils.createDocument();
    const input = generateMock(CloseSurveyInputSchema(), {
      closedAt: "2024-01-01T00:00:00.000Z",
    });

    const updatedDocument = reducer(document, closeSurvey(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "CLOSE_SURVEY",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle reopenSurvey operation", () => {
    const document = utils.createDocument();
    const input = generateMock(ReopenSurveyInputSchema());

    const updatedDocument = reducer(document, reopenSurvey(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "REOPEN_SURVEY",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle regenerateShareToken operation", () => {
    const document = utils.createDocument();
    const input = generateMock(RegenerateShareTokenInputSchema());

    const updatedDocument = reducer(document, regenerateShareToken(input));

    expect(isSurveyDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "REGENERATE_SHARE_TOKEN",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });
});
