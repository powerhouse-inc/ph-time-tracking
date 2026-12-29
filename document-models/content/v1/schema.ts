/**
 * Version 1 of the Content document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use ContentV1 and
 * DocumentOf<typeof ContentV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const contentDocumentType = "powerhouse-ops/content";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type ContentStage = Mutable<SourceOf<typeof declared.ContentStage>>;

export type ContentStatus = Mutable<SourceOf<typeof declared.ContentStatus>>;

export type ContentFormat = Mutable<SourceOf<typeof declared.ContentFormat>>;

export type ContentChannel = Mutable<SourceOf<typeof declared.ContentChannel>>;

export type StageEvent = Mutable<SourceOf<typeof declared.StageEvent>>;

export type AssetLink = Mutable<SourceOf<typeof declared.AssetLink>>;

export type ContentState = Mutable<SourceOf<typeof declared.ContentState>>;

export type SetTitleInput = InputOf<typeof declared.SetTitleInput>;

export type SetBriefInput = InputOf<typeof declared.SetBriefInput>;

export type SetFormatInput = InputOf<typeof declared.SetFormatInput>;

export type SetChannelsInput = InputOf<typeof declared.SetChannelsInput>;

export type SetTargetDateInput = InputOf<typeof declared.SetTargetDateInput>;

export type SetDraftUrlInput = InputOf<typeof declared.SetDraftUrlInput>;

export type SetCampaignInput = InputOf<typeof declared.SetCampaignInput>;

export type AddAssetLinkInput = InputOf<typeof declared.AddAssetLinkInput>;

export type UpdateAssetLinkInput = InputOf<
  typeof declared.UpdateAssetLinkInput
>;

export type RemoveAssetLinkInput = InputOf<
  typeof declared.RemoveAssetLinkInput
>;

export type AssignOwnerInput = InputOf<typeof declared.AssignOwnerInput>;

export type AdvanceStageInput = InputOf<typeof declared.AdvanceStageInput>;

export type PublishInput = InputOf<typeof declared.PublishInput>;

export type ParkInput = InputOf<typeof declared.ParkInput>;

export type KillInput = InputOf<typeof declared.KillInput>;

export type ResumeInput = InputOf<typeof declared.ResumeInput>;

export const ContentDocumentHeaderSchema = BaseDocumentHeaderSchema.extend({
  documentType: z.literal(contentDocumentType),
});

export const ContentPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.ContentState.validator,
});

export const ContentDocumentSchema = z.object({
  header: ContentDocumentHeaderSchema,
  state: ContentPHStateSchema,
  initialState: ContentPHStateSchema,
});

export type Maybe<T> = T | null | undefined;

export type InputMaybe<T> = T | null | undefined;

export type Exact<T extends { [key: string]: unknown }> = {
  [K in keyof T]: T[K];
};

export type MakeOptional<T, K extends keyof T> = Omit<T, K> & {
  [SubKey in K]?: Maybe<T[SubKey]>;
};

export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & {
  [SubKey in K]: Maybe<T[SubKey]>;
};

export type MakeEmpty<
  T extends { [key: string]: unknown },
  K extends keyof T,
> = { [_ in K]?: never };

export type Incremental<T> =
  | T
  | {
      [P in keyof T]?: P extends " $fragmentName" | "__typename" ? T[P] : never;
    };

export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  Address: { input: `${string}:0x${string}`; output: `${string}:0x${string}` };
  Amount: {
    input: { unit?: string; value?: number };
    output: { unit?: string; value?: number };
  };
  Amount_Crypto: {
    input: { unit: string; value: string };
    output: { unit: string; value: string };
  };
  Amount_Currency: {
    input: { unit: string; value: string };
    output: { unit: string; value: string };
  };
  Amount_Fiat: {
    input: { unit: string; value: number };
    output: { unit: string; value: number };
  };
  Amount_Money: { input: number; output: number };
  Amount_Percentage: { input: number; output: number };
  Amount_Tokens: { input: number; output: number };
  AttachmentRef: {
    input: `attachment://v${number}:${string}`;
    output: `attachment://v${number}:${string}`;
  };
  Currency: { input: string; output: string };
  Date: { input: string; output: string };
  DateTime: { input: string; output: string };
  EmailAddress: { input: string; output: string };
  EthereumAddress: { input: string; output: string };
  OID: { input: string; output: string };
  OLabel: { input: string; output: string };
  PHID: { input: string; output: string };
  URL: { input: string; output: string };
  Unknown: { input: unknown; output: unknown };
  Upload: { input: File; output: File };
};

export function AddAssetLinkInputSchema(): z.ZodObject<
  Properties<AddAssetLinkInput>
> {
  return declared.AddAssetLinkInput.validator as unknown as z.ZodObject<
    Properties<AddAssetLinkInput>
  >;
}

export function AdvanceStageInputSchema(): z.ZodObject<
  Properties<AdvanceStageInput>
> {
  return declared.AdvanceStageInput.validator as unknown as z.ZodObject<
    Properties<AdvanceStageInput>
  >;
}

export function AssetLinkSchema(): z.ZodObject<Properties<AssetLink>> {
  return declared.AssetLink.validator as unknown as z.ZodObject<
    Properties<AssetLink>
  >;
}

export function AssignOwnerInputSchema(): z.ZodObject<
  Properties<AssignOwnerInput>
> {
  return declared.AssignOwnerInput.validator as unknown as z.ZodObject<
    Properties<AssignOwnerInput>
  >;
}

export function ContentStateSchema(): z.ZodObject<Properties<ContentState>> {
  return declared.ContentState.validator as unknown as z.ZodObject<
    Properties<ContentState>
  >;
}

export function KillInputSchema(): z.ZodObject<Properties<KillInput>> {
  return declared.KillInput.validator as unknown as z.ZodObject<
    Properties<KillInput>
  >;
}

export function ParkInputSchema(): z.ZodObject<Properties<ParkInput>> {
  return declared.ParkInput.validator as unknown as z.ZodObject<
    Properties<ParkInput>
  >;
}

export function PublishInputSchema(): z.ZodObject<Properties<PublishInput>> {
  return declared.PublishInput.validator as unknown as z.ZodObject<
    Properties<PublishInput>
  >;
}

export function RemoveAssetLinkInputSchema(): z.ZodObject<
  Properties<RemoveAssetLinkInput>
> {
  return declared.RemoveAssetLinkInput.validator as unknown as z.ZodObject<
    Properties<RemoveAssetLinkInput>
  >;
}

export function ResumeInputSchema(): z.ZodObject<Properties<ResumeInput>> {
  return declared.ResumeInput.validator as unknown as z.ZodObject<
    Properties<ResumeInput>
  >;
}

export function SetBriefInputSchema(): z.ZodObject<Properties<SetBriefInput>> {
  return declared.SetBriefInput.validator as unknown as z.ZodObject<
    Properties<SetBriefInput>
  >;
}

export function SetCampaignInputSchema(): z.ZodObject<
  Properties<SetCampaignInput>
> {
  return declared.SetCampaignInput.validator as unknown as z.ZodObject<
    Properties<SetCampaignInput>
  >;
}

export function SetChannelsInputSchema(): z.ZodObject<
  Properties<SetChannelsInput>
> {
  return declared.SetChannelsInput.validator as unknown as z.ZodObject<
    Properties<SetChannelsInput>
  >;
}

export function SetDraftUrlInputSchema(): z.ZodObject<
  Properties<SetDraftUrlInput>
> {
  return declared.SetDraftUrlInput.validator as unknown as z.ZodObject<
    Properties<SetDraftUrlInput>
  >;
}

export function SetFormatInputSchema(): z.ZodObject<
  Properties<SetFormatInput>
> {
  return declared.SetFormatInput.validator as unknown as z.ZodObject<
    Properties<SetFormatInput>
  >;
}

export function SetTargetDateInputSchema(): z.ZodObject<
  Properties<SetTargetDateInput>
> {
  return declared.SetTargetDateInput.validator as unknown as z.ZodObject<
    Properties<SetTargetDateInput>
  >;
}

export function SetTitleInputSchema(): z.ZodObject<Properties<SetTitleInput>> {
  return declared.SetTitleInput.validator as unknown as z.ZodObject<
    Properties<SetTitleInput>
  >;
}

export function StageEventSchema(): z.ZodObject<Properties<StageEvent>> {
  return declared.StageEvent.validator as unknown as z.ZodObject<
    Properties<StageEvent>
  >;
}

export function UpdateAssetLinkInputSchema(): z.ZodObject<
  Properties<UpdateAssetLinkInput>
> {
  return declared.UpdateAssetLinkInput.validator as unknown as z.ZodObject<
    Properties<UpdateAssetLinkInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const ContentChannelSchema = declared.ContentChannel
  .validator as unknown as z.ZodEnum<{ [K in ContentChannel]: K }>;

export const ContentFormatSchema = declared.ContentFormat
  .validator as unknown as z.ZodEnum<{ [K in ContentFormat]: K }>;

export const ContentStageSchema = declared.ContentStage
  .validator as unknown as z.ZodEnum<{ [K in ContentStage]: K }>;

export const ContentStatusSchema = declared.ContentStatus
  .validator as unknown as z.ZodEnum<{ [K in ContentStatus]: K }>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
