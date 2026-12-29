/**
 * The Timesheet document model. Each version is a named export, and
 * `Timesheet` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { timesheetUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { timesheetV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [timesheetV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const TimesheetV1 = family.at(1);

export const Timesheet = TimesheetV1;

export const timesheetUpgradeManifest = family.upgradeManifest;
