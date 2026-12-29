/**
 * WARNING: DO NOT EDIT
 * This file is auto-generated and updated by codegen
 */
import type { UpgradeManifest } from "document-model";
import * as modelSource0 from "./timesheet/index.js";
import * as modelSource1 from "./timetracking-workspace/index.js";

export const upgradeManifests: UpgradeManifest<readonly number[]>[] = [
  modelSource0.timesheetUpgradeManifest,
  modelSource1.timetrackingWorkspaceUpgradeManifest,
];
