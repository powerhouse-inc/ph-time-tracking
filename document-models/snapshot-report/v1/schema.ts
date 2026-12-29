/**
 * Version 1 of the Snapshot Report document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use SnapshotReportV1 and
 * DocumentOf<typeof SnapshotReportV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const snapshotReportDocumentType = "powerhouse/snapshot-report";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type SnapshotReportState = Mutable<
  SourceOf<typeof declared.SnapshotReportState>
>;

export type SnapshotAccount = Mutable<
  SourceOf<typeof declared.SnapshotAccount>
>;

export type TokenBalance = Mutable<SourceOf<typeof declared.TokenBalance>>;

export type SnapshotTransaction = Mutable<
  SourceOf<typeof declared.SnapshotTransaction>
>;

export type AccountType = Mutable<SourceOf<typeof declared.AccountType>>;

export type AccountTypeInput = Mutable<
  SourceOf<typeof declared.AccountTypeInput>
>;

export type TransactionDirection = Mutable<
  SourceOf<typeof declared.TransactionDirection>
>;

export type TransactionDirectionInput = Mutable<
  SourceOf<typeof declared.TransactionDirectionInput>
>;

export type TransactionFlowType = Mutable<
  SourceOf<typeof declared.TransactionFlowType>
>;

export type TransactionFlowTypeInput = Mutable<
  SourceOf<typeof declared.TransactionFlowTypeInput>
>;

export type SetReportConfigInput = InputOf<
  typeof declared.SetReportConfigInput
>;

export type SetAccountsDocumentInput = InputOf<
  typeof declared.SetAccountsDocumentInput
>;

export type SetPeriodInput = InputOf<typeof declared.SetPeriodInput>;

export type AddOwnerIdInput = InputOf<typeof declared.AddOwnerIdInput>;

export type SetPeriodStartInput = InputOf<typeof declared.SetPeriodStartInput>;

export type SetPeriodEndInput = InputOf<typeof declared.SetPeriodEndInput>;

export type RemoveOwnerIdInput = InputOf<typeof declared.RemoveOwnerIdInput>;

export type AddSnapshotAccountInput = InputOf<
  typeof declared.AddSnapshotAccountInput
>;

export type UpdateSnapshotAccountTypeInput = InputOf<
  typeof declared.UpdateSnapshotAccountTypeInput
>;

export type RemoveSnapshotAccountInput = InputOf<
  typeof declared.RemoveSnapshotAccountInput
>;

export type SetStartingBalanceInput = InputOf<
  typeof declared.SetStartingBalanceInput
>;

export type SetEndingBalanceInput = InputOf<
  typeof declared.SetEndingBalanceInput
>;

export type RemoveStartingBalanceInput = InputOf<
  typeof declared.RemoveStartingBalanceInput
>;

export type RemoveEndingBalanceInput = InputOf<
  typeof declared.RemoveEndingBalanceInput
>;

export type AddTransactionInput = InputOf<typeof declared.AddTransactionInput>;

export type RemoveTransactionInput = InputOf<
  typeof declared.RemoveTransactionInput
>;

export type UpdateTransactionFlowTypeInput = InputOf<
  typeof declared.UpdateTransactionFlowTypeInput
>;

export type RecalculateFlowTypesInput = InputOf<
  typeof declared.RecalculateFlowTypesInput
>;

export const SnapshotReportDocumentHeaderSchema =
  BaseDocumentHeaderSchema.extend({
    documentType: z.literal(snapshotReportDocumentType),
  });

export const SnapshotReportPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.SnapshotReportState.validator,
});

export const SnapshotReportDocumentSchema = z.object({
  header: SnapshotReportDocumentHeaderSchema,
  state: SnapshotReportPHStateSchema,
  initialState: SnapshotReportPHStateSchema,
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

export function AddOwnerIdInputSchema(): z.ZodObject<
  Properties<AddOwnerIdInput>
> {
  return declared.AddOwnerIdInput.validator as unknown as z.ZodObject<
    Properties<AddOwnerIdInput>
  >;
}

export function AddSnapshotAccountInputSchema(): z.ZodObject<
  Properties<AddSnapshotAccountInput>
> {
  return declared.AddSnapshotAccountInput.validator as unknown as z.ZodObject<
    Properties<AddSnapshotAccountInput>
  >;
}

export function AddTransactionInputSchema(): z.ZodObject<
  Properties<AddTransactionInput>
> {
  return declared.AddTransactionInput.validator as unknown as z.ZodObject<
    Properties<AddTransactionInput>
  >;
}

export function RecalculateFlowTypesInputSchema(): z.ZodObject<
  Properties<RecalculateFlowTypesInput>
> {
  return declared.RecalculateFlowTypesInput.validator as unknown as z.ZodObject<
    Properties<RecalculateFlowTypesInput>
  >;
}

export function RemoveEndingBalanceInputSchema(): z.ZodObject<
  Properties<RemoveEndingBalanceInput>
> {
  return declared.RemoveEndingBalanceInput.validator as unknown as z.ZodObject<
    Properties<RemoveEndingBalanceInput>
  >;
}

export function RemoveOwnerIdInputSchema(): z.ZodObject<
  Properties<RemoveOwnerIdInput>
> {
  return declared.RemoveOwnerIdInput.validator as unknown as z.ZodObject<
    Properties<RemoveOwnerIdInput>
  >;
}

export function RemoveSnapshotAccountInputSchema(): z.ZodObject<
  Properties<RemoveSnapshotAccountInput>
> {
  return declared.RemoveSnapshotAccountInput
    .validator as unknown as z.ZodObject<
    Properties<RemoveSnapshotAccountInput>
  >;
}

export function RemoveStartingBalanceInputSchema(): z.ZodObject<
  Properties<RemoveStartingBalanceInput>
> {
  return declared.RemoveStartingBalanceInput
    .validator as unknown as z.ZodObject<
    Properties<RemoveStartingBalanceInput>
  >;
}

export function RemoveTransactionInputSchema(): z.ZodObject<
  Properties<RemoveTransactionInput>
> {
  return declared.RemoveTransactionInput.validator as unknown as z.ZodObject<
    Properties<RemoveTransactionInput>
  >;
}

export function SetAccountsDocumentInputSchema(): z.ZodObject<
  Properties<SetAccountsDocumentInput>
> {
  return declared.SetAccountsDocumentInput.validator as unknown as z.ZodObject<
    Properties<SetAccountsDocumentInput>
  >;
}

export function SetEndingBalanceInputSchema(): z.ZodObject<
  Properties<SetEndingBalanceInput>
> {
  return declared.SetEndingBalanceInput.validator as unknown as z.ZodObject<
    Properties<SetEndingBalanceInput>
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

export function SetReportConfigInputSchema(): z.ZodObject<
  Properties<SetReportConfigInput>
> {
  return declared.SetReportConfigInput.validator as unknown as z.ZodObject<
    Properties<SetReportConfigInput>
  >;
}

export function SetStartingBalanceInputSchema(): z.ZodObject<
  Properties<SetStartingBalanceInput>
> {
  return declared.SetStartingBalanceInput.validator as unknown as z.ZodObject<
    Properties<SetStartingBalanceInput>
  >;
}

export function SnapshotAccountSchema(): z.ZodObject<
  Properties<SnapshotAccount>
> {
  return declared.SnapshotAccount.validator as unknown as z.ZodObject<
    Properties<SnapshotAccount>
  >;
}

export function SnapshotReportStateSchema(): z.ZodObject<
  Properties<SnapshotReportState>
> {
  return declared.SnapshotReportState.validator as unknown as z.ZodObject<
    Properties<SnapshotReportState>
  >;
}

export function SnapshotTransactionSchema(): z.ZodObject<
  Properties<SnapshotTransaction>
> {
  return declared.SnapshotTransaction.validator as unknown as z.ZodObject<
    Properties<SnapshotTransaction>
  >;
}

export function TokenBalanceSchema(): z.ZodObject<Properties<TokenBalance>> {
  return declared.TokenBalance.validator as unknown as z.ZodObject<
    Properties<TokenBalance>
  >;
}

export function UpdateSnapshotAccountTypeInputSchema(): z.ZodObject<
  Properties<UpdateSnapshotAccountTypeInput>
> {
  return declared.UpdateSnapshotAccountTypeInput
    .validator as unknown as z.ZodObject<
    Properties<UpdateSnapshotAccountTypeInput>
  >;
}

export function UpdateTransactionFlowTypeInputSchema(): z.ZodObject<
  Properties<UpdateTransactionFlowTypeInput>
> {
  return declared.UpdateTransactionFlowTypeInput
    .validator as unknown as z.ZodObject<
    Properties<UpdateTransactionFlowTypeInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const AccountTypeSchema = declared.AccountType
  .validator as unknown as z.ZodEnum<{ [K in AccountType]: K }>;

export const AccountTypeInputSchema = declared.AccountTypeInput
  .validator as unknown as z.ZodEnum<{ [K in AccountTypeInput]: K }>;

export const TransactionDirectionSchema = declared.TransactionDirection
  .validator as unknown as z.ZodEnum<{ [K in TransactionDirection]: K }>;

export const TransactionDirectionInputSchema = declared
  .TransactionDirectionInput.validator as unknown as z.ZodEnum<{
  [K in TransactionDirectionInput]: K;
}>;

export const TransactionFlowTypeSchema = declared.TransactionFlowType
  .validator as unknown as z.ZodEnum<{ [K in TransactionFlowType]: K }>;

export const TransactionFlowTypeInputSchema = declared.TransactionFlowTypeInput
  .validator as unknown as z.ZodEnum<{ [K in TransactionFlowTypeInput]: K }>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
