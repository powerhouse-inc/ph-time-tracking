import { generateMock } from "document-model/mock";
import {
  addAssetLink,
  AddAssetLinkInputSchema,
  isContentDocument,
  reducer,
  removeAssetLink,
  RemoveAssetLinkInputSchema,
  setBrief,
  SetBriefInputSchema,
  setCampaign,
  SetCampaignInputSchema,
  setChannels,
  SetChannelsInputSchema,
  setDraftUrl,
  SetDraftUrlInputSchema,
  setFormat,
  SetFormatInputSchema,
  setTargetDate,
  SetTargetDateInputSchema,
  setTitle,
  SetTitleInputSchema,
  updateAssetLink,
  UpdateAssetLinkInputSchema,
  utils,
} from "document-models/content/v1";
import { describe, expect, it } from "vitest";

describe("DefinitionOperations", () => {
  it("should handle setTitle operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetTitleInputSchema());

    const updatedDocument = reducer(document, setTitle(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe("SET_TITLE");
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setBrief operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetBriefInputSchema());

    const updatedDocument = reducer(document, setBrief(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe("SET_BRIEF");
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setFormat operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetFormatInputSchema());

    const updatedDocument = reducer(document, setFormat(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe("SET_FORMAT");
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setChannels operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetChannelsInputSchema());

    const updatedDocument = reducer(document, setChannels(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "SET_CHANNELS",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setTargetDate operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetTargetDateInputSchema(), {
      targetDate: "2024-01-01T00:00:00.000Z",
    });

    const updatedDocument = reducer(document, setTargetDate(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "SET_TARGET_DATE",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setDraftUrl operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetDraftUrlInputSchema(), {
      draftUrl: "https://example.com",
    });

    const updatedDocument = reducer(document, setDraftUrl(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "SET_DRAFT_URL",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle setCampaign operation", () => {
    const document = utils.createDocument();
    const input = generateMock(SetCampaignInputSchema());

    const updatedDocument = reducer(document, setCampaign(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "SET_CAMPAIGN",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle addAssetLink operation", () => {
    const document = utils.createDocument();
    const input = generateMock(AddAssetLinkInputSchema(), {
      url: "https://example.com",
    });

    const updatedDocument = reducer(document, addAssetLink(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "ADD_ASSET_LINK",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle updateAssetLink operation", () => {
    const document = utils.createDocument();
    const input = generateMock(UpdateAssetLinkInputSchema(), {
      url: "https://example.com",
    });

    const updatedDocument = reducer(document, updateAssetLink(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "UPDATE_ASSET_LINK",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });

  it("should handle removeAssetLink operation", () => {
    const document = utils.createDocument();
    const input = generateMock(RemoveAssetLinkInputSchema());

    const updatedDocument = reducer(document, removeAssetLink(input));

    expect(isContentDocument(updatedDocument)).toBe(true);
    expect(updatedDocument.operations.global).toHaveLength(1);
    // A rejected operation records its error; give it the state it needs.
    expect(updatedDocument.operations.global[0].error).toBeUndefined();
    expect(updatedDocument.operations.global[0].action.type).toBe(
      "REMOVE_ASSET_LINK",
    );
    expect(updatedDocument.operations.global[0].action.input).toStrictEqual(
      input,
    );
    expect(updatedDocument.operations.global[0].index).toEqual(0);
  });
});
