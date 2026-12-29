/**
 * Version 1 of the ExpenseReport document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use ExpenseReportV1 and
 * DocumentOf<typeof ExpenseReportV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const expenseReportDocumentType = "powerhouse/expense-report";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type ExpenseReportState = Mutable<
  SourceOf<typeof declared.ExpenseReportState>
>;

export type ExpenseReportStatus = Mutable<
  SourceOf<typeof declared.ExpenseReportStatus>
>;

export type Wallet = Mutable<SourceOf<typeof declared.Wallet>>;

export type LineItemGroup = Mutable<SourceOf<typeof declared.LineItemGroup>>;

export type GroupTotals = Mutable<SourceOf<typeof declared.GroupTotals>>;

export type LineItem = Mutable<SourceOf<typeof declared.LineItem>>;

export type AddWalletInput = InputOf<typeof declared.AddWalletInput>;

export type RemoveWalletInput = InputOf<typeof declared.RemoveWalletInput>;

export type AddBillingStatementInput = InputOf<
  typeof declared.AddBillingStatementInput
>;

export type RemoveBillingStatementInput = InputOf<
  typeof declared.RemoveBillingStatementInput
>;

export type AddLineItemInput = InputOf<typeof declared.AddLineItemInput>;

export type LineItemInput = InputOf<typeof declared.LineItemInput>;

export type UpdateLineItemInput = InputOf<typeof declared.UpdateLineItemInput>;

export type RemoveLineItemInput = InputOf<typeof declared.RemoveLineItemInput>;

export type AddLineItemGroupInput = InputOf<
  typeof declared.AddLineItemGroupInput
>;

export type UpdateLineItemGroupInput = InputOf<
  typeof declared.UpdateLineItemGroupInput
>;

export type RemoveLineItemGroupInput = InputOf<
  typeof declared.RemoveLineItemGroupInput
>;

export type SetGroupTotalsInput = InputOf<typeof declared.SetGroupTotalsInput>;

export type GroupTotalsInput = InputOf<typeof declared.GroupTotalsInput>;

export type RemoveGroupTotalsInput = InputOf<
  typeof declared.RemoveGroupTotalsInput
>;

export type SetPeriodStartInput = InputOf<typeof declared.SetPeriodStartInput>;

export type SetPeriodEndInput = InputOf<typeof declared.SetPeriodEndInput>;

export type UpdateWalletInput = InputOf<typeof declared.UpdateWalletInput>;

export type SetOwnerIdInput = InputOf<typeof declared.SetOwnerIdInput>;

export type SetStatusInput = InputOf<typeof declared.SetStatusInput>;

export type ExpenseReportStatusInput = Mutable<
  SourceOf<typeof declared.ExpenseReportStatusInput>
>;

export type SetPeriodInput = InputOf<typeof declared.SetPeriodInput>;

export const ExpenseReportDocumentHeaderSchema =
  BaseDocumentHeaderSchema.extend({
    documentType: z.literal(expenseReportDocumentType),
  });

export const ExpenseReportPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.ExpenseReportState.validator,
});

export const ExpenseReportDocumentSchema = z.object({
  header: ExpenseReportDocumentHeaderSchema,
  state: ExpenseReportPHStateSchema,
  initialState: ExpenseReportPHStateSchema,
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

export function AddBillingStatementInputSchema(): z.ZodObject<
  Properties<AddBillingStatementInput>
> {
  return declared.AddBillingStatementInput.validator as unknown as z.ZodObject<
    Properties<AddBillingStatementInput>
  >;
}

export function AddLineItemGroupInputSchema(): z.ZodObject<
  Properties<AddLineItemGroupInput>
> {
  return declared.AddLineItemGroupInput.validator as unknown as z.ZodObject<
    Properties<AddLineItemGroupInput>
  >;
}

export function AddLineItemInputSchema(): z.ZodObject<
  Properties<AddLineItemInput>
> {
  return declared.AddLineItemInput.validator as unknown as z.ZodObject<
    Properties<AddLineItemInput>
  >;
}

export function AddWalletInputSchema(): z.ZodObject<
  Properties<AddWalletInput>
> {
  return declared.AddWalletInput.validator as unknown as z.ZodObject<
    Properties<AddWalletInput>
  >;
}

export function ExpenseReportStateSchema(): z.ZodObject<
  Properties<ExpenseReportState>
> {
  return declared.ExpenseReportState.validator as unknown as z.ZodObject<
    Properties<ExpenseReportState>
  >;
}

export function GroupTotalsSchema(): z.ZodObject<Properties<GroupTotals>> {
  return declared.GroupTotals.validator as unknown as z.ZodObject<
    Properties<GroupTotals>
  >;
}

export function GroupTotalsInputSchema(): z.ZodObject<
  Properties<GroupTotalsInput>
> {
  return declared.GroupTotalsInput.validator as unknown as z.ZodObject<
    Properties<GroupTotalsInput>
  >;
}

export function LineItemSchema(): z.ZodObject<Properties<LineItem>> {
  return declared.LineItem.validator as unknown as z.ZodObject<
    Properties<LineItem>
  >;
}

export function LineItemGroupSchema(): z.ZodObject<Properties<LineItemGroup>> {
  return declared.LineItemGroup.validator as unknown as z.ZodObject<
    Properties<LineItemGroup>
  >;
}

export function LineItemInputSchema(): z.ZodObject<Properties<LineItemInput>> {
  return declared.LineItemInput.validator as unknown as z.ZodObject<
    Properties<LineItemInput>
  >;
}

export function RemoveBillingStatementInputSchema(): z.ZodObject<
  Properties<RemoveBillingStatementInput>
> {
  return declared.RemoveBillingStatementInput
    .validator as unknown as z.ZodObject<
    Properties<RemoveBillingStatementInput>
  >;
}

export function RemoveGroupTotalsInputSchema(): z.ZodObject<
  Properties<RemoveGroupTotalsInput>
> {
  return declared.RemoveGroupTotalsInput.validator as unknown as z.ZodObject<
    Properties<RemoveGroupTotalsInput>
  >;
}

export function RemoveLineItemGroupInputSchema(): z.ZodObject<
  Properties<RemoveLineItemGroupInput>
> {
  return declared.RemoveLineItemGroupInput.validator as unknown as z.ZodObject<
    Properties<RemoveLineItemGroupInput>
  >;
}

export function RemoveLineItemInputSchema(): z.ZodObject<
  Properties<RemoveLineItemInput>
> {
  return declared.RemoveLineItemInput.validator as unknown as z.ZodObject<
    Properties<RemoveLineItemInput>
  >;
}

export function RemoveWalletInputSchema(): z.ZodObject<
  Properties<RemoveWalletInput>
> {
  return declared.RemoveWalletInput.validator as unknown as z.ZodObject<
    Properties<RemoveWalletInput>
  >;
}

export function SetGroupTotalsInputSchema(): z.ZodObject<
  Properties<SetGroupTotalsInput>
> {
  return declared.SetGroupTotalsInput.validator as unknown as z.ZodObject<
    Properties<SetGroupTotalsInput>
  >;
}

export function SetOwnerIdInputSchema(): z.ZodObject<
  Properties<SetOwnerIdInput>
> {
  return declared.SetOwnerIdInput.validator as unknown as z.ZodObject<
    Properties<SetOwnerIdInput>
  >;
}

export function SetPeriodEndInputSchema(): z.ZodObject<
  Properties<SetPeriodEndInput>
> {
  return declared.SetPeriodEndInput.validator as unknown as z.ZodObject<
    Properties<SetPeriodEndInput>
  >;
}

export function SetPeriodInputSchema(): z.ZodObject<
  Properties<SetPeriodInput>
> {
  return declared.SetPeriodInput.validator as unknown as z.ZodObject<
    Properties<SetPeriodInput>
  >;
}

export function SetPeriodStartInputSchema(): z.ZodObject<
  Properties<SetPeriodStartInput>
> {
  return declared.SetPeriodStartInput.validator as unknown as z.ZodObject<
    Properties<SetPeriodStartInput>
  >;
}

export function SetStatusInputSchema(): z.ZodObject<
  Properties<SetStatusInput>
> {
  return declared.SetStatusInput.validator as unknown as z.ZodObject<
    Properties<SetStatusInput>
  >;
}

export function UpdateLineItemGroupInputSchema(): z.ZodObject<
  Properties<UpdateLineItemGroupInput>
> {
  return declared.UpdateLineItemGroupInput.validator as unknown as z.ZodObject<
    Properties<UpdateLineItemGroupInput>
  >;
}

export function UpdateLineItemInputSchema(): z.ZodObject<
  Properties<UpdateLineItemInput>
> {
  return declared.UpdateLineItemInput.validator as unknown as z.ZodObject<
    Properties<UpdateLineItemInput>
  >;
}

export function UpdateWalletInputSchema(): z.ZodObject<
  Properties<UpdateWalletInput>
> {
  return declared.UpdateWalletInput.validator as unknown as z.ZodObject<
    Properties<UpdateWalletInput>
  >;
}

export function WalletSchema(): z.ZodObject<Properties<Wallet>> {
  return declared.Wallet.validator as unknown as z.ZodObject<
    Properties<Wallet>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const ExpenseReportStatusSchema = declared.ExpenseReportStatus
  .validator as unknown as z.ZodEnum<{ [K in ExpenseReportStatus]: K }>;

export const ExpenseReportStatusInputSchema = declared.ExpenseReportStatusInput
  .validator as unknown as z.ZodEnum<{ [K in ExpenseReportStatusInput]: K }>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
