/**
 * Version 1 of the OperationalHubProfile document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use OperationalHubProfileV1 and
 * DocumentOf<typeof OperationalHubProfileV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const operationalHubProfileDocumentType =
  "powerhouse/operational-hub-profile";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type OperationalHubProfileState = Mutable<
  SourceOf<typeof declared.OperationalHubProfileState>
>;

export type SetOperationalHubNameInput = InputOf<
  typeof declared.SetOperationalHubNameInput
>;

export type SetOperatorTeamInput = InputOf<
  typeof declared.SetOperatorTeamInput
>;

export type AddSubteamInput = InputOf<typeof declared.AddSubteamInput>;

export type RemoveSubteamInput = InputOf<typeof declared.RemoveSubteamInput>;

export const OperationalHubProfileDocumentHeaderSchema =
  BaseDocumentHeaderSchema.extend({
    documentType: z.literal(operationalHubProfileDocumentType),
  });

export const OperationalHubProfilePHStateSchema =
  BaseDocumentStateSchema.extend({
    global: declared.OperationalHubProfileState.validator,
  });

export const OperationalHubProfileDocumentSchema = z.object({
  header: OperationalHubProfileDocumentHeaderSchema,
  state: OperationalHubProfilePHStateSchema,
  initialState: OperationalHubProfilePHStateSchema,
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

export function AddSubteamInputSchema(): z.ZodObject<
  Properties<AddSubteamInput>
> {
  return declared.AddSubteamInput.validator as unknown as z.ZodObject<
    Properties<AddSubteamInput>
  >;
}

export function OperationalHubProfileStateSchema(): z.ZodObject<
  Properties<OperationalHubProfileState>
> {
  return declared.OperationalHubProfileState
    .validator as unknown as z.ZodObject<
    Properties<OperationalHubProfileState>
  >;
}

export function RemoveSubteamInputSchema(): z.ZodObject<
  Properties<RemoveSubteamInput>
> {
  return declared.RemoveSubteamInput.validator as unknown as z.ZodObject<
    Properties<RemoveSubteamInput>
  >;
}

export function SetOperationalHubNameInputSchema(): z.ZodObject<
  Properties<SetOperationalHubNameInput>
> {
  return declared.SetOperationalHubNameInput
    .validator as unknown as z.ZodObject<
    Properties<SetOperationalHubNameInput>
  >;
}

export function SetOperatorTeamInputSchema(): z.ZodObject<
  Properties<SetOperatorTeamInput>
> {
  return declared.SetOperatorTeamInput.validator as unknown as z.ZodObject<
    Properties<SetOperatorTeamInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
