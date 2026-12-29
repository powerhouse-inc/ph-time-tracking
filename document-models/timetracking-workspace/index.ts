/**
 * The TimetrackingWorkspace document model. Each version is a named export, and
 * `TimetrackingWorkspace` is the latest one.
 */
import {
  defineDocumentModelFamily,
  materialize,
  type SourceOf,
} from "document-model";
import { timetrackingWorkspaceUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import type * as declared from "./v1/definition.js";
import { timetrackingWorkspaceV1 } from "./v1/index.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [timetrackingWorkspaceV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const TimetrackingWorkspaceV1 = family.at(1);

export const TimetrackingWorkspace = TimetrackingWorkspaceV1;

export const timetrackingWorkspaceUpgradeManifest = family.upgradeManifest;

export type WorkspaceState = SourceOf<
  typeof declared.TimetrackingWorkspaceState
>;
export type Project = SourceOf<typeof declared.Project>;
export type Client = SourceOf<typeof declared.Client>;
export type Member = SourceOf<typeof declared.Member>;
export type Role = Member["role"];
