/**
 * The Snapshot Report document model. Each version is a named export, and
 * `SnapshotReport` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { snapshotReportUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { snapshotReportV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [snapshotReportV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const SnapshotReportV1 = family.at(1);

export const SnapshotReport = SnapshotReportV1;

export const snapshotReportUpgradeManifest = family.upgradeManifest;
