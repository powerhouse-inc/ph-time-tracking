/**
 * Version 1 of the Survey document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use SurveyV1 and
 * DocumentOf<typeof SurveyV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const surveyDocumentType = "powerhouse-ops/survey";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type SurveyKind = Mutable<SourceOf<typeof declared.SurveyKind>>;

export type SurveyStatus = Mutable<SourceOf<typeof declared.SurveyStatus>>;

export type QuestionType = Mutable<SourceOf<typeof declared.QuestionType>>;

export type GridColumnType = Mutable<SourceOf<typeof declared.GridColumnType>>;

export type QuestionOption = Mutable<SourceOf<typeof declared.QuestionOption>>;

export type RatingScale = Mutable<SourceOf<typeof declared.RatingScale>>;

export type GridColumn = Mutable<SourceOf<typeof declared.GridColumn>>;

export type SurveySection = Mutable<SourceOf<typeof declared.SurveySection>>;

export type SurveyQuestion = Mutable<SourceOf<typeof declared.SurveyQuestion>>;

export type GridCell = Mutable<SourceOf<typeof declared.GridCell>>;

export type GridRow = Mutable<SourceOf<typeof declared.GridRow>>;

export type Answer = Mutable<SourceOf<typeof declared.Answer>>;

export type SurveyResponse = Mutable<SourceOf<typeof declared.SurveyResponse>>;

export type SurveyState = Mutable<SourceOf<typeof declared.SurveyState>>;

export type SetTitleInput = InputOf<typeof declared.SetTitleInput>;

export type SetDescriptionInput = InputOf<typeof declared.SetDescriptionInput>;

export type SetSurveyKindInput = InputOf<typeof declared.SetSurveyKindInput>;

export type SetRecipientInput = InputOf<typeof declared.SetRecipientInput>;

export type AddSectionInput = InputOf<typeof declared.AddSectionInput>;

export type UpdateSectionInput = InputOf<typeof declared.UpdateSectionInput>;

export type DeleteSectionInput = InputOf<typeof declared.DeleteSectionInput>;

export type ReorderSectionsInput = InputOf<
  typeof declared.ReorderSectionsInput
>;

export type AddQuestionInput = InputOf<typeof declared.AddQuestionInput>;

export type AddQuestionOptionInput = InputOf<
  typeof declared.AddQuestionOptionInput
>;

export type AddQuestionRatingScaleInput = InputOf<
  typeof declared.AddQuestionRatingScaleInput
>;

export type AddQuestionColumnInput = InputOf<
  typeof declared.AddQuestionColumnInput
>;

export type UpdateQuestionInput = InputOf<typeof declared.UpdateQuestionInput>;

export type UpdateQuestionOptionInput = InputOf<
  typeof declared.UpdateQuestionOptionInput
>;

export type UpdateQuestionRatingScaleInput = InputOf<
  typeof declared.UpdateQuestionRatingScaleInput
>;

export type UpdateQuestionColumnInput = InputOf<
  typeof declared.UpdateQuestionColumnInput
>;

export type DeleteQuestionInput = InputOf<typeof declared.DeleteQuestionInput>;

export type MoveQuestionInput = InputOf<typeof declared.MoveQuestionInput>;

export type ReorderQuestionsInput = InputOf<
  typeof declared.ReorderQuestionsInput
>;

export type PublishSurveyInput = InputOf<typeof declared.PublishSurveyInput>;

export type CloseSurveyInput = InputOf<typeof declared.CloseSurveyInput>;

export type ReopenSurveyInput = InputOf<typeof declared.ReopenSurveyInput>;

export type RegenerateShareTokenInput = InputOf<
  typeof declared.RegenerateShareTokenInput
>;

export type AddResponseInput = InputOf<typeof declared.AddResponseInput>;

export type AddResponseAnswerInput = InputOf<
  typeof declared.AddResponseAnswerInput
>;

export type AddResponseRowInput = InputOf<typeof declared.AddResponseRowInput>;

export type AddResponseCellInput = InputOf<
  typeof declared.AddResponseCellInput
>;

export type DeleteResponseInput = InputOf<typeof declared.DeleteResponseInput>;

export const SurveyDocumentHeaderSchema = BaseDocumentHeaderSchema.extend({
  documentType: z.literal(surveyDocumentType),
});

export const SurveyPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.SurveyState.validator,
});

export const SurveyDocumentSchema = z.object({
  header: SurveyDocumentHeaderSchema,
  state: SurveyPHStateSchema,
  initialState: SurveyPHStateSchema,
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

export function AddQuestionColumnInputSchema(): z.ZodObject<
  Properties<AddQuestionColumnInput>
> {
  return declared.AddQuestionColumnInput.validator as unknown as z.ZodObject<
    Properties<AddQuestionColumnInput>
  >;
}

export function AddQuestionInputSchema(): z.ZodObject<
  Properties<AddQuestionInput>
> {
  return declared.AddQuestionInput.validator as unknown as z.ZodObject<
    Properties<AddQuestionInput>
  >;
}

export function AddQuestionOptionInputSchema(): z.ZodObject<
  Properties<AddQuestionOptionInput>
> {
  return declared.AddQuestionOptionInput.validator as unknown as z.ZodObject<
    Properties<AddQuestionOptionInput>
  >;
}

export function AddQuestionRatingScaleInputSchema(): z.ZodObject<
  Properties<AddQuestionRatingScaleInput>
> {
  return declared.AddQuestionRatingScaleInput
    .validator as unknown as z.ZodObject<
    Properties<AddQuestionRatingScaleInput>
  >;
}

export function AddResponseAnswerInputSchema(): z.ZodObject<
  Properties<AddResponseAnswerInput>
> {
  return declared.AddResponseAnswerInput.validator as unknown as z.ZodObject<
    Properties<AddResponseAnswerInput>
  >;
}

export function AddResponseCellInputSchema(): z.ZodObject<
  Properties<AddResponseCellInput>
> {
  return declared.AddResponseCellInput.validator as unknown as z.ZodObject<
    Properties<AddResponseCellInput>
  >;
}

export function AddResponseInputSchema(): z.ZodObject<
  Properties<AddResponseInput>
> {
  return declared.AddResponseInput.validator as unknown as z.ZodObject<
    Properties<AddResponseInput>
  >;
}

export function AddResponseRowInputSchema(): z.ZodObject<
  Properties<AddResponseRowInput>
> {
  return declared.AddResponseRowInput.validator as unknown as z.ZodObject<
    Properties<AddResponseRowInput>
  >;
}

export function AddSectionInputSchema(): z.ZodObject<
  Properties<AddSectionInput>
> {
  return declared.AddSectionInput.validator as unknown as z.ZodObject<
    Properties<AddSectionInput>
  >;
}

export function AnswerSchema(): z.ZodObject<Properties<Answer>> {
  return declared.Answer.validator as unknown as z.ZodObject<
    Properties<Answer>
  >;
}

export function CloseSurveyInputSchema(): z.ZodObject<
  Properties<CloseSurveyInput>
> {
  return declared.CloseSurveyInput.validator as unknown as z.ZodObject<
    Properties<CloseSurveyInput>
  >;
}

export function DeleteQuestionInputSchema(): z.ZodObject<
  Properties<DeleteQuestionInput>
> {
  return declared.DeleteQuestionInput.validator as unknown as z.ZodObject<
    Properties<DeleteQuestionInput>
  >;
}

export function DeleteResponseInputSchema(): z.ZodObject<
  Properties<DeleteResponseInput>
> {
  return declared.DeleteResponseInput.validator as unknown as z.ZodObject<
    Properties<DeleteResponseInput>
  >;
}

export function DeleteSectionInputSchema(): z.ZodObject<
  Properties<DeleteSectionInput>
> {
  return declared.DeleteSectionInput.validator as unknown as z.ZodObject<
    Properties<DeleteSectionInput>
  >;
}

export function GridCellSchema(): z.ZodObject<Properties<GridCell>> {
  return declared.GridCell.validator as unknown as z.ZodObject<
    Properties<GridCell>
  >;
}

export function GridColumnSchema(): z.ZodObject<Properties<GridColumn>> {
  return declared.GridColumn.validator as unknown as z.ZodObject<
    Properties<GridColumn>
  >;
}

export function GridRowSchema(): z.ZodObject<Properties<GridRow>> {
  return declared.GridRow.validator as unknown as z.ZodObject<
    Properties<GridRow>
  >;
}

export function MoveQuestionInputSchema(): z.ZodObject<
  Properties<MoveQuestionInput>
> {
  return declared.MoveQuestionInput.validator as unknown as z.ZodObject<
    Properties<MoveQuestionInput>
  >;
}

export function PublishSurveyInputSchema(): z.ZodObject<
  Properties<PublishSurveyInput>
> {
  return declared.PublishSurveyInput.validator as unknown as z.ZodObject<
    Properties<PublishSurveyInput>
  >;
}

export function QuestionOptionSchema(): z.ZodObject<
  Properties<QuestionOption>
> {
  return declared.QuestionOption.validator as unknown as z.ZodObject<
    Properties<QuestionOption>
  >;
}

export function RatingScaleSchema(): z.ZodObject<Properties<RatingScale>> {
  return declared.RatingScale.validator as unknown as z.ZodObject<
    Properties<RatingScale>
  >;
}

export function RegenerateShareTokenInputSchema(): z.ZodObject<
  Properties<RegenerateShareTokenInput>
> {
  return declared.RegenerateShareTokenInput.validator as unknown as z.ZodObject<
    Properties<RegenerateShareTokenInput>
  >;
}

export function ReopenSurveyInputSchema(): z.ZodObject<
  Properties<ReopenSurveyInput>
> {
  return declared.ReopenSurveyInput.validator as unknown as z.ZodObject<
    Properties<ReopenSurveyInput>
  >;
}

export function ReorderQuestionsInputSchema(): z.ZodObject<
  Properties<ReorderQuestionsInput>
> {
  return declared.ReorderQuestionsInput.validator as unknown as z.ZodObject<
    Properties<ReorderQuestionsInput>
  >;
}

export function ReorderSectionsInputSchema(): z.ZodObject<
  Properties<ReorderSectionsInput>
> {
  return declared.ReorderSectionsInput.validator as unknown as z.ZodObject<
    Properties<ReorderSectionsInput>
  >;
}

export function SetDescriptionInputSchema(): z.ZodObject<
  Properties<SetDescriptionInput>
> {
  return declared.SetDescriptionInput.validator as unknown as z.ZodObject<
    Properties<SetDescriptionInput>
  >;
}

export function SetRecipientInputSchema(): z.ZodObject<
  Properties<SetRecipientInput>
> {
  return declared.SetRecipientInput.validator as unknown as z.ZodObject<
    Properties<SetRecipientInput>
  >;
}

export function SetSurveyKindInputSchema(): z.ZodObject<
  Properties<SetSurveyKindInput>
> {
  return declared.SetSurveyKindInput.validator as unknown as z.ZodObject<
    Properties<SetSurveyKindInput>
  >;
}

export function SetTitleInputSchema(): z.ZodObject<Properties<SetTitleInput>> {
  return declared.SetTitleInput.validator as unknown as z.ZodObject<
    Properties<SetTitleInput>
  >;
}

export function SurveyQuestionSchema(): z.ZodObject<
  Properties<SurveyQuestion>
> {
  return declared.SurveyQuestion.validator as unknown as z.ZodObject<
    Properties<SurveyQuestion>
  >;
}

export function SurveyResponseSchema(): z.ZodObject<
  Properties<SurveyResponse>
> {
  return declared.SurveyResponse.validator as unknown as z.ZodObject<
    Properties<SurveyResponse>
  >;
}

export function SurveySectionSchema(): z.ZodObject<Properties<SurveySection>> {
  return declared.SurveySection.validator as unknown as z.ZodObject<
    Properties<SurveySection>
  >;
}

export function SurveyStateSchema(): z.ZodObject<Properties<SurveyState>> {
  return declared.SurveyState.validator as unknown as z.ZodObject<
    Properties<SurveyState>
  >;
}

export function UpdateQuestionColumnInputSchema(): z.ZodObject<
  Properties<UpdateQuestionColumnInput>
> {
  return declared.UpdateQuestionColumnInput.validator as unknown as z.ZodObject<
    Properties<UpdateQuestionColumnInput>
  >;
}

export function UpdateQuestionInputSchema(): z.ZodObject<
  Properties<UpdateQuestionInput>
> {
  return declared.UpdateQuestionInput.validator as unknown as z.ZodObject<
    Properties<UpdateQuestionInput>
  >;
}

export function UpdateQuestionOptionInputSchema(): z.ZodObject<
  Properties<UpdateQuestionOptionInput>
> {
  return declared.UpdateQuestionOptionInput.validator as unknown as z.ZodObject<
    Properties<UpdateQuestionOptionInput>
  >;
}

export function UpdateQuestionRatingScaleInputSchema(): z.ZodObject<
  Properties<UpdateQuestionRatingScaleInput>
> {
  return declared.UpdateQuestionRatingScaleInput
    .validator as unknown as z.ZodObject<
    Properties<UpdateQuestionRatingScaleInput>
  >;
}

export function UpdateSectionInputSchema(): z.ZodObject<
  Properties<UpdateSectionInput>
> {
  return declared.UpdateSectionInput.validator as unknown as z.ZodObject<
    Properties<UpdateSectionInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const GridColumnTypeSchema = declared.GridColumnType
  .validator as unknown as z.ZodEnum<{ [K in GridColumnType]: K }>;

export const QuestionTypeSchema = declared.QuestionType
  .validator as unknown as z.ZodEnum<{ [K in QuestionType]: K }>;

export const SurveyKindSchema = declared.SurveyKind
  .validator as unknown as z.ZodEnum<{ [K in SurveyKind]: K }>;

export const SurveyStatusSchema = declared.SurveyStatus
  .validator as unknown as z.ZodEnum<{ [K in SurveyStatus]: K }>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
