/**
 * Version 1 of the AccountTransactions document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use AccountTransactionsV1 and
 * DocumentOf<typeof AccountTransactionsV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const accountTransactionsDocumentType =
  "powerhouse/account-transactions";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type AccountTransactionsState = Mutable<
  SourceOf<typeof declared.AccountTransactionsState>
>;

export type Account = Mutable<SourceOf<typeof declared.Account>>;

export type TransactionDetails = Mutable<
  SourceOf<typeof declared.TransactionDetails>
>;

export type TransactionEntry = Mutable<
  SourceOf<typeof declared.TransactionEntry>
>;

export type Budget = Mutable<SourceOf<typeof declared.Budget>>;

export type TransactionDirection = Mutable<
  SourceOf<typeof declared.TransactionDirection>
>;

export type TransactionDirectionInput = Mutable<
  SourceOf<typeof declared.TransactionDirectionInput>
>;

export type SetAccountInput = InputOf<typeof declared.SetAccountInput>;

export type AddTransactionInput = InputOf<typeof declared.AddTransactionInput>;

export type UpdateTransactionInput = InputOf<
  typeof declared.UpdateTransactionInput
>;

export type DeleteTransactionInput = InputOf<
  typeof declared.DeleteTransactionInput
>;

export type UpdateTransactionPeriodInput = InputOf<
  typeof declared.UpdateTransactionPeriodInput
>;

export type AddBudgetInput = InputOf<typeof declared.AddBudgetInput>;

export type UpdateBudgetInput = InputOf<typeof declared.UpdateBudgetInput>;

export type DeleteBudgetInput = InputOf<typeof declared.DeleteBudgetInput>;

export const AccountTransactionsDocumentHeaderSchema =
  BaseDocumentHeaderSchema.extend({
    documentType: z.literal(accountTransactionsDocumentType),
  });

export const AccountTransactionsPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.AccountTransactionsState.validator,
});

export const AccountTransactionsDocumentSchema = z.object({
  header: AccountTransactionsDocumentHeaderSchema,
  state: AccountTransactionsPHStateSchema,
  initialState: AccountTransactionsPHStateSchema,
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

export function AccountSchema(): z.ZodObject<Properties<Account>> {
  return declared.Account.validator as unknown as z.ZodObject<
    Properties<Account>
  >;
}

export function AccountTransactionsStateSchema(): z.ZodObject<
  Properties<AccountTransactionsState>
> {
  return declared.AccountTransactionsState.validator as unknown as z.ZodObject<
    Properties<AccountTransactionsState>
  >;
}

export function AddBudgetInputSchema(): z.ZodObject<
  Properties<AddBudgetInput>
> {
  return declared.AddBudgetInput.validator as unknown as z.ZodObject<
    Properties<AddBudgetInput>
  >;
}

export function AddTransactionInputSchema(): z.ZodObject<
  Properties<AddTransactionInput>
> {
  return declared.AddTransactionInput.validator as unknown as z.ZodObject<
    Properties<AddTransactionInput>
  >;
}

export function BudgetSchema(): z.ZodObject<Properties<Budget>> {
  return declared.Budget.validator as unknown as z.ZodObject<
    Properties<Budget>
  >;
}

export function DeleteBudgetInputSchema(): z.ZodObject<
  Properties<DeleteBudgetInput>
> {
  return declared.DeleteBudgetInput.validator as unknown as z.ZodObject<
    Properties<DeleteBudgetInput>
  >;
}

export function DeleteTransactionInputSchema(): z.ZodObject<
  Properties<DeleteTransactionInput>
> {
  return declared.DeleteTransactionInput.validator as unknown as z.ZodObject<
    Properties<DeleteTransactionInput>
  >;
}

export function SetAccountInputSchema(): z.ZodObject<
  Properties<SetAccountInput>
> {
  return declared.SetAccountInput.validator as unknown as z.ZodObject<
    Properties<SetAccountInput>
  >;
}

export function TransactionDetailsSchema(): z.ZodObject<
  Properties<TransactionDetails>
> {
  return declared.TransactionDetails.validator as unknown as z.ZodObject<
    Properties<TransactionDetails>
  >;
}

export function TransactionEntrySchema(): z.ZodObject<
  Properties<TransactionEntry>
> {
  return declared.TransactionEntry.validator as unknown as z.ZodObject<
    Properties<TransactionEntry>
  >;
}

export function UpdateBudgetInputSchema(): z.ZodObject<
  Properties<UpdateBudgetInput>
> {
  return declared.UpdateBudgetInput.validator as unknown as z.ZodObject<
    Properties<UpdateBudgetInput>
  >;
}

export function UpdateTransactionInputSchema(): z.ZodObject<
  Properties<UpdateTransactionInput>
> {
  return declared.UpdateTransactionInput.validator as unknown as z.ZodObject<
    Properties<UpdateTransactionInput>
  >;
}

export function UpdateTransactionPeriodInputSchema(): z.ZodObject<
  Properties<UpdateTransactionPeriodInput>
> {
  return declared.UpdateTransactionPeriodInput
    .validator as unknown as z.ZodObject<
    Properties<UpdateTransactionPeriodInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const TransactionDirectionSchema = declared.TransactionDirection
  .validator as unknown as z.ZodEnum<{ [K in TransactionDirection]: K }>;

export const TransactionDirectionInputSchema = declared
  .TransactionDirectionInput.validator as unknown as z.ZodEnum<{
  [K in TransactionDirectionInput]: K;
}>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
