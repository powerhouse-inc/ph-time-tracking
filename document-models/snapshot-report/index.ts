/**
 * The Snapshot Report document model. Each version is a named export, and
 * SnapshotReport is the latest one. The names the latest version's generated
 * code exported come from ./v1/index.ts. Written by ph migrate.
 */
export {
  SnapshotReport,
  snapshotReportUpgradeManifest,
  SnapshotReportV1,
} from "./family.js";

export * from "./v1/index.js";
