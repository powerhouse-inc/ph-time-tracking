/**
 * Version 1 of the Accounts document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use AccountsV1 and
 * DocumentOf<typeof AccountsV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const accountsDocumentType = "powerhouse/accounts";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type AccountsState = Mutable<SourceOf<typeof declared.AccountsState>>;

export type AccountEntry = Mutable<SourceOf<typeof declared.AccountEntry>>;

export type AccountType = Mutable<SourceOf<typeof declared.AccountType>>;

export type KycAmlStatusType = Mutable<
  SourceOf<typeof declared.KycAmlStatusType>
>;

export type AccountTypeInput = Mutable<
  SourceOf<typeof declared.AccountTypeInput>
>;

export type KycAmlStatusTypeInput = Mutable<
  SourceOf<typeof declared.KycAmlStatusTypeInput>
>;

export type AddAccountInput = InputOf<typeof declared.AddAccountInput>;

export type UpdateAccountInput = InputOf<typeof declared.UpdateAccountInput>;

export type DeleteAccountInput = InputOf<typeof declared.DeleteAccountInput>;

export type UpdateKycStatusInput = InputOf<
  typeof declared.UpdateKycStatusInput
>;

export const AccountsDocumentHeaderSchema = BaseDocumentHeaderSchema.extend({
  documentType: z.literal(accountsDocumentType),
});

export const AccountsPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.AccountsState.validator,
});

export const AccountsDocumentSchema = z.object({
  header: AccountsDocumentHeaderSchema,
  state: AccountsPHStateSchema,
  initialState: AccountsPHStateSchema,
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

export function AccountEntrySchema(): z.ZodObject<Properties<AccountEntry>> {
  return declared.AccountEntry.validator as unknown as z.ZodObject<
    Properties<AccountEntry>
  >;
}

export function AccountsStateSchema(): z.ZodObject<Properties<AccountsState>> {
  return declared.AccountsState.validator as unknown as z.ZodObject<
    Properties<AccountsState>
  >;
}

export function AddAccountInputSchema(): z.ZodObject<
  Properties<AddAccountInput>
> {
  return declared.AddAccountInput.validator as unknown as z.ZodObject<
    Properties<AddAccountInput>
  >;
}

export function DeleteAccountInputSchema(): z.ZodObject<
  Properties<DeleteAccountInput>
> {
  return declared.DeleteAccountInput.validator as unknown as z.ZodObject<
    Properties<DeleteAccountInput>
  >;
}

export function UpdateAccountInputSchema(): z.ZodObject<
  Properties<UpdateAccountInput>
> {
  return declared.UpdateAccountInput.validator as unknown as z.ZodObject<
    Properties<UpdateAccountInput>
  >;
}

export function UpdateKycStatusInputSchema(): z.ZodObject<
  Properties<UpdateKycStatusInput>
> {
  return declared.UpdateKycStatusInput.validator as unknown as z.ZodObject<
    Properties<UpdateKycStatusInput>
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

export const KycAmlStatusTypeSchema = declared.KycAmlStatusType
  .validator as unknown as z.ZodEnum<{ [K in KycAmlStatusType]: K }>;

export const KycAmlStatusTypeInputSchema = declared.KycAmlStatusTypeInput
  .validator as unknown as z.ZodEnum<{ [K in KycAmlStatusTypeInput]: K }>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
