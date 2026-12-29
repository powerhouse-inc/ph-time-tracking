/**
 * Version 1 of the TimetrackingWorkspace document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The types and schemas, which read only ./definition.ts.
 * Written by ph migrate. New code can use TimetrackingWorkspaceV1 and
 * DocumentOf<typeof TimetrackingWorkspaceV1> from the model instead.
 */
import {
  BaseDocumentHeaderSchema,
  BaseDocumentStateSchema,
  type InputOf,
  type SourceOf,
} from "document-model";
import { z } from "zod";
import * as declared from "./definition.js";

export const timetrackingWorkspaceDocumentType =
  "powerhouse/timetracking-workspace";

type Mutable<T> = T extends readonly (infer TItem)[]
  ? Mutable<TItem>[]
  : T extends object
    ? { -readonly [K in keyof T]: Mutable<T[K]> }
    : T;

export type TimetrackingWorkspaceState = Mutable<
  SourceOf<typeof declared.TimetrackingWorkspaceState>
>;

export type Member = Mutable<SourceOf<typeof declared.Member>>;

export type Client = Mutable<SourceOf<typeof declared.Client>>;

export type Project = Mutable<SourceOf<typeof declared.Project>>;

export type MemberRole = Mutable<SourceOf<typeof declared.MemberRole>>;

export type MemberStatus = Mutable<SourceOf<typeof declared.MemberStatus>>;

export type EntityStatus = Mutable<SourceOf<typeof declared.EntityStatus>>;

export type SetWorkspaceNameInput = InputOf<
  typeof declared.SetWorkspaceNameInput
>;

export type AddMemberInput = InputOf<typeof declared.AddMemberInput>;

export type UpdateMemberInput = InputOf<typeof declared.UpdateMemberInput>;

export type SetMemberRoleInput = InputOf<typeof declared.SetMemberRoleInput>;

export type ArchiveMemberInput = InputOf<typeof declared.ArchiveMemberInput>;

export type AddClientInput = InputOf<typeof declared.AddClientInput>;

export type UpdateClientInput = InputOf<typeof declared.UpdateClientInput>;

export type ArchiveClientInput = InputOf<typeof declared.ArchiveClientInput>;

export type AddProjectInput = InputOf<typeof declared.AddProjectInput>;

export type UpdateProjectInput = InputOf<typeof declared.UpdateProjectInput>;

export type ArchiveProjectInput = InputOf<typeof declared.ArchiveProjectInput>;

export const TimetrackingWorkspaceDocumentHeaderSchema =
  BaseDocumentHeaderSchema.extend({
    documentType: z.literal(timetrackingWorkspaceDocumentType),
  });

export const TimetrackingWorkspacePHStateSchema =
  BaseDocumentStateSchema.extend({
    global: declared.TimetrackingWorkspaceState.validator,
  });

export const TimetrackingWorkspaceDocumentSchema = z.object({
  header: TimetrackingWorkspaceDocumentHeaderSchema,
  state: TimetrackingWorkspacePHStateSchema,
  initialState: TimetrackingWorkspacePHStateSchema,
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

export function AddClientInputSchema(): z.ZodObject<
  Properties<AddClientInput>
> {
  return declared.AddClientInput.validator as unknown as z.ZodObject<
    Properties<AddClientInput>
  >;
}

export function AddMemberInputSchema(): z.ZodObject<
  Properties<AddMemberInput>
> {
  return declared.AddMemberInput.validator as unknown as z.ZodObject<
    Properties<AddMemberInput>
  >;
}

export function AddProjectInputSchema(): z.ZodObject<
  Properties<AddProjectInput>
> {
  return declared.AddProjectInput.validator as unknown as z.ZodObject<
    Properties<AddProjectInput>
  >;
}

export function ArchiveClientInputSchema(): z.ZodObject<
  Properties<ArchiveClientInput>
> {
  return declared.ArchiveClientInput.validator as unknown as z.ZodObject<
    Properties<ArchiveClientInput>
  >;
}

export function ArchiveMemberInputSchema(): z.ZodObject<
  Properties<ArchiveMemberInput>
> {
  return declared.ArchiveMemberInput.validator as unknown as z.ZodObject<
    Properties<ArchiveMemberInput>
  >;
}

export function ArchiveProjectInputSchema(): z.ZodObject<
  Properties<ArchiveProjectInput>
> {
  return declared.ArchiveProjectInput.validator as unknown as z.ZodObject<
    Properties<ArchiveProjectInput>
  >;
}

export function ClientSchema(): z.ZodObject<Properties<Client>> {
  return declared.Client.validator as unknown as z.ZodObject<
    Properties<Client>
  >;
}

export function MemberSchema(): z.ZodObject<Properties<Member>> {
  return declared.Member.validator as unknown as z.ZodObject<
    Properties<Member>
  >;
}

export function ProjectSchema(): z.ZodObject<Properties<Project>> {
  return declared.Project.validator as unknown as z.ZodObject<
    Properties<Project>
  >;
}

export function SetMemberRoleInputSchema(): z.ZodObject<
  Properties<SetMemberRoleInput>
> {
  return declared.SetMemberRoleInput.validator as unknown as z.ZodObject<
    Properties<SetMemberRoleInput>
  >;
}

export function SetWorkspaceNameInputSchema(): z.ZodObject<
  Properties<SetWorkspaceNameInput>
> {
  return declared.SetWorkspaceNameInput.validator as unknown as z.ZodObject<
    Properties<SetWorkspaceNameInput>
  >;
}

export function TimetrackingWorkspaceStateSchema(): z.ZodObject<
  Properties<TimetrackingWorkspaceState>
> {
  return declared.TimetrackingWorkspaceState
    .validator as unknown as z.ZodObject<
    Properties<TimetrackingWorkspaceState>
  >;
}

export function UpdateClientInputSchema(): z.ZodObject<
  Properties<UpdateClientInput>
> {
  return declared.UpdateClientInput.validator as unknown as z.ZodObject<
    Properties<UpdateClientInput>
  >;
}

export function UpdateMemberInputSchema(): z.ZodObject<
  Properties<UpdateMemberInput>
> {
  return declared.UpdateMemberInput.validator as unknown as z.ZodObject<
    Properties<UpdateMemberInput>
  >;
}

export function UpdateProjectInputSchema(): z.ZodObject<
  Properties<UpdateProjectInput>
> {
  return declared.UpdateProjectInput.validator as unknown as z.ZodObject<
    Properties<UpdateProjectInput>
  >;
}

export type definedNonNullAny = {};

export const isDefinedNonNullAny = (v: any): v is definedNonNullAny =>
  v !== undefined && v !== null;

export const definedNonNullAnySchema = z
  .any()
  .refine((v) => isDefinedNonNullAny(v));

export const EntityStatusSchema = declared.EntityStatus
  .validator as unknown as z.ZodEnum<{ [K in EntityStatus]: K }>;

export const MemberRoleSchema = declared.MemberRole
  .validator as unknown as z.ZodEnum<{ [K in MemberRole]: K }>;

export const MemberStatusSchema = declared.MemberStatus
  .validator as unknown as z.ZodEnum<{ [K in MemberStatus]: K }>;

type Properties<T> = Required<{ [K in keyof T]: z.ZodType<T[K]> }>;
