/**
 * WARNING: DO NOT EDIT
 * This file is auto-generated and updated by codegen
 */
import type { EditorModule } from "document-model";
import type {
  SnapshotReportAction,
  SnapshotReportDocument,
} from "document-models/snapshot-report";
import { lazy } from "react";

/** Document editor module for the "powerhouse/snapshot-report" document type */
export const SnapshotReport: EditorModule<
  SnapshotReportDocument,
  SnapshotReportAction
> = {
  Component: lazy(() => import("./editor.js")),
  documentTypes: ["powerhouse/snapshot-report"],
  config: {
    id: "powerhouse-snapshot-report-editor",
    name: "Snapshot Report",
  },
};
