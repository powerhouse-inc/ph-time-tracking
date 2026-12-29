/**
 * WARNING: DO NOT EDIT
 * This file is auto-generated and updated by codegen
 */
import type { EditorModule } from "document-model";
import type {
  ExpenseReportAction,
  ExpenseReportDocument,
} from "document-models/expense-report";
import { lazy } from "react";

/** Document editor module for the "powerhouse/expense-report" document type */
export const ExpenseReport: EditorModule<
  ExpenseReportDocument,
  ExpenseReportAction
> = {
  Component: lazy(() => import("./editor.js")),
  documentTypes: ["powerhouse/expense-report"],
  config: {
    id: "powerhouse-expense-report-editor",
    name: "Expense Report",
  },
};
