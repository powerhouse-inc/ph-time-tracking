/**
 * Version 1 of the Billing Statement document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use BillingStatementV1 and
 * DocumentOf<typeof BillingStatementV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const billingStatementDocumentType = "powerhouse/billing-statement";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type BillingStatementState = Mutable<
  SourceOf<typeof declared.BillingStatementState>
>;

export type BillingStatementLineItem = Mutable<
  SourceOf<typeof declared.BillingStatementLineItem>
>;

export type BillingStatementTag = Mutable<
  SourceOf<typeof declared.BillingStatementTag>
>;

export type BillingStatementStatus = Mutable<
  SourceOf<typeof declared.BillingStatementStatus>
>;

export type BillingStatementStatusInput = Mutable<
  SourceOf<typeof declared.BillingStatementStatusInput>
>;

export type BillingStatementUnit = Mutable<
  SourceOf<typeof declared.BillingStatementUnit>
>;

export type BillingStatementUnitInput = Mutable<
  SourceOf<typeof declared.BillingStatementUnitInput>
>;

export type EditBillingStatementInput = InputOf<
  typeof declared.EditBillingStatementInput
>;

export type EditContributorInput = InputOf<
  typeof declared.EditContributorInput
>;

export type EditStatusInput = InputOf<typeof declared.EditStatusInput>;

export type AddLineItemInput = InputOf<typeof declared.AddLineItemInput>;

export type EditLineItemInput = InputOf<typeof declared.EditLineItemInput>;

export type DeleteLineItemInput = InputOf<typeof declared.DeleteLineItemInput>;

export type EditLineItemTagInput = InputOf<
  typeof declared.EditLineItemTagInput
>;

export const BillingStatementDocumentHeaderSchema =
  BaseDocumentHeaderSchema.extend({
    documentType: z.literal(billingStatementDocumentType),
  });

export const BillingStatementPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.BillingStatementState.validator,
});

export const BillingStatementDocumentSchema = z.object({
  header: BillingStatementDocumentHeaderSchema,
  state: BillingStatementPHStateSchema,
  initialState: BillingStatementPHStateSchema,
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

export function AddLineItemInputSchema(): z.ZodObject<
  Properties<AddLineItemInput>
> {
  return declared.AddLineItemInput.validator as unknown as z.ZodObject<
    Properties<AddLineItemInput>
  >;
}

export function BillingStatementLineItemSchema(): z.ZodObject<
  Properties<BillingStatementLineItem>
> {
  return declared.BillingStatementLineItem.validator as unknown as z.ZodObject<
    Properties<BillingStatementLineItem>
  >;
}

export function BillingStatementStateSchema(): z.ZodObject<
  Properties<BillingStatementState>
> {
  return declared.BillingStatementState.validator as unknown as z.ZodObject<
    Properties<BillingStatementState>
  >;
}

export function BillingStatementTagSchema(): z.ZodObject<
  Properties<BillingStatementTag>
> {
  return declared.BillingStatementTag.validator as unknown as z.ZodObject<
    Properties<BillingStatementTag>
  >;
}

export function DeleteLineItemInputSchema(): z.ZodObject<
  Properties<DeleteLineItemInput>
> {
  return declared.DeleteLineItemInput.validator as unknown as z.ZodObject<
    Properties<DeleteLineItemInput>
  >;
}

export function EditBillingStatementInputSchema(): z.ZodObject<
  Properties<EditBillingStatementInput>
> {
  return declared.EditBillingStatementInput.validator as unknown as z.ZodObject<
    Properties<EditBillingStatementInput>
  >;
}

export function EditContributorInputSchema(): z.ZodObject<
  Properties<EditContributorInput>
> {
  return declared.EditContributorInput.validator as unknown as z.ZodObject<
    Properties<EditContributorInput>
  >;
}

export function EditLineItemInputSchema(): z.ZodObject<
  Properties<EditLineItemInput>
> {
  return declared.EditLineItemInput.validator as unknown as z.ZodObject<
    Properties<EditLineItemInput>
  >;
}

export function EditLineItemTagInputSchema(): z.ZodObject<
  Properties<EditLineItemTagInput>
> {
  return declared.EditLineItemTagInput.validator as unknown as z.ZodObject<
    Properties<EditLineItemTagInput>
  >;
}

export function EditStatusInputSchema(): z.ZodObject<
  Properties<EditStatusInput>
> {
  return declared.EditStatusInput.validator as unknown as z.ZodObject<
    Properties<EditStatusInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const BillingStatementStatusSchema = declared.BillingStatementStatus
  .validator as unknown as z.ZodEnum<{ [K in BillingStatementStatus]: K }>;

export const BillingStatementStatusInputSchema = declared
  .BillingStatementStatusInput.validator as unknown as z.ZodEnum<{
  [K in BillingStatementStatusInput]: K;
}>;

export const BillingStatementUnitSchema = declared.BillingStatementUnit
  .validator as unknown as z.ZodEnum<{ [K in BillingStatementUnit]: K }>;

export const BillingStatementUnitInputSchema = declared
  .BillingStatementUnitInput.validator as unknown as z.ZodEnum<{
  [K in BillingStatementUnitInput]: K;
}>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
