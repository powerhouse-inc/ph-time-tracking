/**
 * Version 1 of the Timesheet document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use TimesheetV1 and
 * DocumentOf<typeof TimesheetV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const timesheetDocumentType = "powerhouse/timesheet";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type TimesheetState = Mutable<SourceOf<typeof declared.TimesheetState>>;

export type TimeEntry = Mutable<SourceOf<typeof declared.TimeEntry>>;

export type RunningEntry = Mutable<SourceOf<typeof declared.RunningEntry>>;

export type SetOwnerInput = InputOf<typeof declared.SetOwnerInput>;

export type StartTimerInput = InputOf<typeof declared.StartTimerInput>;

export type StopTimerInput = InputOf<typeof declared.StopTimerInput>;

export type DiscardTimerInput = InputOf<typeof declared.DiscardTimerInput>;

export type AddEntryInput = InputOf<typeof declared.AddEntryInput>;

export type UpdateEntryInput = InputOf<typeof declared.UpdateEntryInput>;

export type DeleteEntryInput = InputOf<typeof declared.DeleteEntryInput>;

export const TimesheetDocumentHeaderSchema = BaseDocumentHeaderSchema.extend({
  documentType: z.literal(timesheetDocumentType),
});

export const TimesheetPHStateSchema = BaseDocumentStateSchema.extend({
  global: declared.TimesheetState.validator,
});

export const TimesheetDocumentSchema = z.object({
  header: TimesheetDocumentHeaderSchema,
  state: TimesheetPHStateSchema,
  initialState: TimesheetPHStateSchema,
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

export function AddEntryInputSchema(): z.ZodObject<Properties<AddEntryInput>> {
  return declared.AddEntryInput.validator as unknown as z.ZodObject<
    Properties<AddEntryInput>
  >;
}

export function DeleteEntryInputSchema(): z.ZodObject<
  Properties<DeleteEntryInput>
> {
  return declared.DeleteEntryInput.validator as unknown as z.ZodObject<
    Properties<DeleteEntryInput>
  >;
}

export function DiscardTimerInputSchema(): z.ZodObject<
  Properties<DiscardTimerInput>
> {
  return declared.DiscardTimerInput.validator as unknown as z.ZodObject<
    Properties<DiscardTimerInput>
  >;
}

export function RunningEntrySchema(): z.ZodObject<Properties<RunningEntry>> {
  return declared.RunningEntry.validator as unknown as z.ZodObject<
    Properties<RunningEntry>
  >;
}

export function SetOwnerInputSchema(): z.ZodObject<Properties<SetOwnerInput>> {
  return declared.SetOwnerInput.validator as unknown as z.ZodObject<
    Properties<SetOwnerInput>
  >;
}

export function StartTimerInputSchema(): z.ZodObject<
  Properties<StartTimerInput>
> {
  return declared.StartTimerInput.validator as unknown as z.ZodObject<
    Properties<StartTimerInput>
  >;
}

export function StopTimerInputSchema(): z.ZodObject<
  Properties<StopTimerInput>
> {
  return declared.StopTimerInput.validator as unknown as z.ZodObject<
    Properties<StopTimerInput>
  >;
}

export function TimeEntrySchema(): z.ZodObject<Properties<TimeEntry>> {
  return declared.TimeEntry.validator as unknown as z.ZodObject<
    Properties<TimeEntry>
  >;
}

export function TimesheetStateSchema(): z.ZodObject<
  Properties<TimesheetState>
> {
  return declared.TimesheetState.validator as unknown as z.ZodObject<
    Properties<TimesheetState>
  >;
}

export function UpdateEntryInputSchema(): z.ZodObject<
  Properties<UpdateEntryInput>
> {
  return declared.UpdateEntryInput.validator as unknown as z.ZodObject<
    Properties<UpdateEntryInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
