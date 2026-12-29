/**
 * The TimetrackingWorkspace document model. Each version is a named export, and
 * `TimetrackingWorkspace` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { timetrackingWorkspaceUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { timetrackingWorkspaceV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [timetrackingWorkspaceV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const TimetrackingWorkspaceV1 = family.at(1);

export const TimetrackingWorkspace = TimetrackingWorkspaceV1;

export const timetrackingWorkspaceUpgradeManifest = family.upgradeManifest;
