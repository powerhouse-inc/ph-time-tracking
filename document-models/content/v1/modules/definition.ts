/**
 * The Content definition operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddAssetLinkInput,
  contentModel,
  RemoveAssetLinkInput,
  SetBriefInput,
  SetCampaignInput,
  SetChannelsInput,
  SetDraftUrlInput,
  SetFormatInput,
  SetTargetDateInput,
  SetTitleInput,
  UpdateAssetLinkInput,
} from "../definition.js";
import { AssetLinkNotFoundError, AssetSourceRequiredError } from "../errors.js";

export const contentDefinition = contentModel.module("definition", {
  description: "Content, targeting, dates, and links.",
  operations: (scopes) => ({
    setTitle: scopes.global({
      description: "Set the item title.",
      input: SetTitleInput,
      reduce(state, _input, { action }) {
        state.title = action.input.title;
      },
    }),
    setBrief: scopes.global({
      description: "Set the item brief / short description.",
      input: SetBriefInput,
      reduce(state, _input, { action }) {
        state.brief = action.input.brief || null;
      },
    }),
    setFormat: scopes.global({
      description: "Set the content format.",
      input: SetFormatInput,
      reduce(state, _input, { action }) {
        state.format = action.input.format;
      },
    }),
    setChannels: scopes.global({
      description: "Set the target channels (replaces the whole set).",
      input: SetChannelsInput,
      reduce(state, _input, { action }) {
        state.channels = action.input.channels;
      },
    }),
    setTargetDate: scopes.global({
      description: "Set (or clear) the target/publish date.",
      input: SetTargetDateInput,
      reduce(state, _input, { action }) {
        state.targetDate = action.input.targetDate || null;
      },
    }),
    setDraftUrl: scopes.global({
      description: "Set (or clear) the draft link.",
      input: SetDraftUrlInput,
      reduce(state, _input, { action }) {
        state.draftUrl = action.input.draftUrl || null;
      },
    }),
    setCampaign: scopes.global({
      description:
        "Set (or clear) the soft campaign reference and its cached name.",
      input: SetCampaignInput,
      reduce(state, _input, { action }) {
        state.campaignId = action.input.campaignId || null;
        state.campaignName = action.input.campaignName || null;
      },
    }),
    addAssetLink: scopes.global({
      description: "Add a related-asset link.",
      input: AddAssetLinkInput,
      errors: [AssetSourceRequiredError],
      reduce(state, _input, { action }) {
        if (!action.input.url && !action.input.attachmentRef) {
          throw new AssetSourceRequiredError(
            "An asset link needs either a url or an uploaded file",
          );
        }
        state.assetLinks.push({
          id: action.input.id,
          label: action.input.label || null,
          url: action.input.url || null,
          attachmentRef: action.input.attachmentRef || null,
          fileName: action.input.fileName || null,
          mimeType: action.input.mimeType || null,
          sizeBytes: action.input.sizeBytes ?? null,
        });
      },
    }),
    updateAssetLink: scopes.global({
      description: "Update a related-asset link.",
      input: UpdateAssetLinkInput,
      errors: [AssetLinkNotFoundError],
      reduce(state, _input, { action }) {
        const link = state.assetLinks.find((l) => l.id === action.input.id);
        if (!link) {
          throw new AssetLinkNotFoundError("Asset link not found");
        }
        if (action.input.label !== undefined)
          link.label = action.input.label ?? null;
        if (action.input.url) link.url = action.input.url;
      },
    }),
    removeAssetLink: scopes.global({
      description: "Remove a related-asset link.",
      input: RemoveAssetLinkInput,
      errors: [AssetLinkNotFoundError],
      reduce(state, _input, { action }) {
        const index = state.assetLinks.findIndex(
          (l) => l.id === action.input.id,
        );
        if (index === -1) {
          throw new AssetLinkNotFoundError("Asset link not found");
        }
        state.assetLinks.splice(index, 1);
      },
    }),
  }),
});
