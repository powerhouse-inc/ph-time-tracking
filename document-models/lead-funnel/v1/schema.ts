/**
 * Version 1 of the Lead Funnel document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use LeadFunnelV1 and
 * DocumentOf<typeof LeadFunnelV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const leadFunnelDocumentType = "crm/lead-funnel";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type LeadFunnelState = Mutable<
  SourceOf<typeof declared.LeadFunnelState>
>;

export type Lead = Mutable<SourceOf<typeof declared.Lead>>;

export type Activity = Mutable<SourceOf<typeof declared.Activity>>;

export type LeadStage = Mutable<SourceOf<typeof declared.LeadStage>>;

export type LeadSource = Mutable<SourceOf<typeof declared.LeadSource>>;

export type LeadPriority = Mutable<SourceOf<typeof declared.LeadPriority>>;

export type ActivityType = Mutable<SourceOf<typeof declared.ActivityType>>;

export type SetFunnelNameInput = InputOf<typeof declared.SetFunnelNameInput>;

export type AddLeadInput = InputOf<typeof declared.AddLeadInput>;

export type UpdateLeadInput = InputOf<typeof declared.UpdateLeadInput>;

export type MoveLeadInput = InputOf<typeof declared.MoveLeadInput>;

export type ReorderLeadInput = InputOf<typeof declared.ReorderLeadInput>;

export type DeleteLeadInput = InputOf<typeof declared.DeleteLeadInput>;

export type AddActivityInput = InputOf<typeof declared.AddActivityInput>;

export type DeleteActivityInput = InputOf<typeof declared.DeleteActivityInput>;

export type AddTagInput = InputOf<typeof declared.AddTagInput>;

export type RemoveTagInput = InputOf<typeof declared.RemoveTagInput>;

export const LeadFunnelDocumentHeaderSchema = BaseDocumentHeaderSchema.extend({
  documentType: z.literal(leadFunnelDocumentType),
});

export const LeadFunnelPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.LeadFunnelState.validator,
});

export const LeadFunnelDocumentSchema = z.object({
  header: LeadFunnelDocumentHeaderSchema,
  state: LeadFunnelPHStateSchema,
  initialState: LeadFunnelPHStateSchema,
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

export function ActivitySchema(): z.ZodObject<Properties<Activity>> {
  return declared.Activity.validator as unknown as z.ZodObject<
    Properties<Activity>
  >;
}

export function AddActivityInputSchema(): z.ZodObject<
  Properties<AddActivityInput>
> {
  return declared.AddActivityInput.validator as unknown as z.ZodObject<
    Properties<AddActivityInput>
  >;
}

export function AddLeadInputSchema(): z.ZodObject<Properties<AddLeadInput>> {
  return declared.AddLeadInput.validator as unknown as z.ZodObject<
    Properties<AddLeadInput>
  >;
}

export function AddTagInputSchema(): z.ZodObject<Properties<AddTagInput>> {
  return declared.AddTagInput.validator as unknown as z.ZodObject<
    Properties<AddTagInput>
  >;
}

export function DeleteActivityInputSchema(): z.ZodObject<
  Properties<DeleteActivityInput>
> {
  return declared.DeleteActivityInput.validator as unknown as z.ZodObject<
    Properties<DeleteActivityInput>
  >;
}

export function DeleteLeadInputSchema(): z.ZodObject<
  Properties<DeleteLeadInput>
> {
  return declared.DeleteLeadInput.validator as unknown as z.ZodObject<
    Properties<DeleteLeadInput>
  >;
}

export function LeadSchema(): z.ZodObject<Properties<Lead>> {
  return declared.Lead.validator as unknown as z.ZodObject<Properties<Lead>>;
}

export function LeadFunnelStateSchema(): z.ZodObject<
  Properties<LeadFunnelState>
> {
  return declared.LeadFunnelState.validator as unknown as z.ZodObject<
    Properties<LeadFunnelState>
  >;
}

export function MoveLeadInputSchema(): z.ZodObject<Properties<MoveLeadInput>> {
  return declared.MoveLeadInput.validator as unknown as z.ZodObject<
    Properties<MoveLeadInput>
  >;
}

export function RemoveTagInputSchema(): z.ZodObject<
  Properties<RemoveTagInput>
> {
  return declared.RemoveTagInput.validator as unknown as z.ZodObject<
    Properties<RemoveTagInput>
  >;
}

export function ReorderLeadInputSchema(): z.ZodObject<
  Properties<ReorderLeadInput>
> {
  return declared.ReorderLeadInput.validator as unknown as z.ZodObject<
    Properties<ReorderLeadInput>
  >;
}

export function SetFunnelNameInputSchema(): z.ZodObject<
  Properties<SetFunnelNameInput>
> {
  return declared.SetFunnelNameInput.validator as unknown as z.ZodObject<
    Properties<SetFunnelNameInput>
  >;
}

export function UpdateLeadInputSchema(): z.ZodObject<
  Properties<UpdateLeadInput>
> {
  return declared.UpdateLeadInput.validator as unknown as z.ZodObject<
    Properties<UpdateLeadInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const ActivityTypeSchema = declared.ActivityType
  .validator as unknown as z.ZodEnum<{ [K in ActivityType]: K }>;

export const LeadPrioritySchema = declared.LeadPriority
  .validator as unknown as z.ZodEnum<{ [K in LeadPriority]: K }>;

export const LeadSourceSchema = declared.LeadSource
  .validator as unknown as z.ZodEnum<{ [K in LeadSource]: K }>;

export const LeadStageSchema = declared.LeadStage
  .validator as unknown as z.ZodEnum<{ [K in LeadStage]: K }>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
