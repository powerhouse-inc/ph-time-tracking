/**
 * Version 1 of the Content document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const ContentStage = ph.enum("ContentStage", {
  values: ["IDEA", "DRAFTING", "REVIEW", "SCHEDULED", "PUBLISHED", "REPURPOSE"],
});

export const ContentStatus = ph.enum("ContentStatus", {
  values: ["ACTIVE", "PARKED", "KILLED"],
});

export const ContentFormat = ph.enum("ContentFormat", {
  values: [
    "POST",
    "ARTICLE",
    "VIDEO",
    "ONE_PAGER",
    "DM_SCRIPT",
    "LEAD_MAGNET",
    "OTHER",
  ],
});

export const ContentChannel = ph.enum("ContentChannel", {
  values: [
    "LINKEDIN",
    "REDDIT",
    "DISCORD",
    "TELEGRAM",
    "FACEBOOK_GROUP",
    "FORUM",
    "DIRECTORY",
    "EMAIL",
    "WEB",
    "OTHER",
  ],
});

export const StageEvent = ph.object("StageEvent", {
  fields: {
    id: ph.OID({ required: true }),
    fromStage: ph.ref(ContentStage),
    toStage: ph.ref(ContentStage, { required: true }),
    actor: ph.String(),
    timestamp: ph.DateTime({ required: true }),
    note: ph.String(),
  },
});

export const AssetLink = ph.object("AssetLink", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String(),
    url: ph.URL(),
    attachmentRef: ph.AttachmentRef(),
    fileName: ph.String(),
    mimeType: ph.String(),
    sizeBytes: ph.Int(),
  },
});

export const ContentState = ph.object("ContentState", {
  fields: {
    title: ph.String({ required: true }),
    brief: ph.String(),
    format: ph.ref(ContentFormat, { required: true }),
    channels: ph.list(ph.ref(ContentChannel, { required: true }), {
      required: true,
    }),
    currentStage: ph.ref(ContentStage, { required: true }),
    status: ph.ref(ContentStatus, { required: true }),
    dispositionReason: ph.String(),
    owner: ph.String(),
    targetDate: ph.Date(),
    publishedUrl: ph.URL(),
    publishedDate: ph.Date(),
    draftUrl: ph.URL(),
    assetLinks: ph.list(ph.ref(AssetLink, { required: true }), {
      required: true,
    }),
    campaignId: ph.PHID(),
    campaignName: ph.String(),
    history: ph.list(ph.ref(StageEvent, { required: true }), {
      required: true,
    }),
    createdAt: ph.DateTime(),
    updatedAt: ph.DateTime(),
  },
});

export const SetTitleInput = ph.input("SetTitleInput", {
  fields: { title: ph.String({ required: true }) },
});

export const SetBriefInput = ph.input("SetBriefInput", {
  fields: { brief: ph.String() },
});

export const SetFormatInput = ph.input("SetFormatInput", {
  fields: { format: ph.ref(ContentFormat, { required: true }) },
});

export const SetChannelsInput = ph.input("SetChannelsInput", {
  fields: {
    channels: ph.list(ph.ref(ContentChannel, { required: true }), {
      required: true,
    }),
  },
});

export const SetTargetDateInput = ph.input("SetTargetDateInput", {
  fields: { targetDate: ph.Date() },
});

export const SetDraftUrlInput = ph.input("SetDraftUrlInput", {
  fields: { draftUrl: ph.URL() },
});

export const SetCampaignInput = ph.input("SetCampaignInput", {
  fields: { campaignId: ph.PHID(), campaignName: ph.String() },
});

export const AddAssetLinkInput = ph.input("AddAssetLinkInput", {
  fields: {
    id: ph.OID({ required: true }),
    label: ph.String(),
    url: ph.URL(),
    attachmentRef: ph.AttachmentRef(),
    fileName: ph.String(),
    mimeType: ph.String(),
    sizeBytes: ph.Int(),
  },
});

export const UpdateAssetLinkInput = ph.input("UpdateAssetLinkInput", {
  fields: { id: ph.OID({ required: true }), label: ph.String(), url: ph.URL() },
});

export const RemoveAssetLinkInput = ph.input("RemoveAssetLinkInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const AssignOwnerInput = ph.input("AssignOwnerInput", {
  fields: {
    owner: ph.String({ required: true }),
    timestamp: ph.DateTime({ required: true }),
  },
});

export const AdvanceStageInput = ph.input("AdvanceStageInput", {
  fields: {
    eventId: ph.OID({ required: true }),
    toStage: ph.ref(ContentStage, { required: true }),
    actor: ph.String(),
    timestamp: ph.DateTime({ required: true }),
    note: ph.String(),
  },
});

export const PublishInput = ph.input("PublishInput", {
  fields: {
    eventId: ph.OID({ required: true }),
    publishedUrl: ph.URL({ required: true }),
    publishedDate: ph.Date({ required: true }),
    actor: ph.String(),
    timestamp: ph.DateTime({ required: true }),
    note: ph.String(),
  },
});

export const ParkInput = ph.input("ParkInput", {
  fields: {
    eventId: ph.OID({ required: true }),
    reason: ph.String({ required: true }),
    actor: ph.String(),
    timestamp: ph.DateTime({ required: true }),
  },
});

export const KillInput = ph.input("KillInput", {
  fields: {
    eventId: ph.OID({ required: true }),
    reason: ph.String({ required: true }),
    actor: ph.String(),
    timestamp: ph.DateTime({ required: true }),
  },
});

export const ResumeInput = ph.input("ResumeInput", {
  fields: {
    eventId: ph.OID({ required: true }),
    actor: ph.String(),
    timestamp: ph.DateTime({ required: true }),
  },
});

export const contentModel = defineDocumentModel({
  id: "powerhouse-ops/content",
  name: "Content",
  description:
    "A lead-gen content pipeline item: one document per content piece moving through a lightweight stage machine (idea to published to repurpose), with an owner, target channels, dates, links, an append-only stage history, and a soft campaign reference.",
  extension: "cnt",
  version: 1,
  author: { name: "Powerhouse", website: "https://powerhouse.inc" },

  scopes: {
    global: {
      schema: ContentState,
      initialValue: {
        title: "",
        brief: null,
        format: "POST",
        channels: [],
        currentStage: "IDEA",
        status: "ACTIVE",
        dispositionReason: null,
        owner: null,
        targetDate: null,
        publishedUrl: null,
        publishedDate: null,
        draftUrl: null,
        assetLinks: [],
        campaignId: null,
        campaignName: null,
        history: [],
        createdAt: null,
        updatedAt: null,
      },
    },
  },
});
