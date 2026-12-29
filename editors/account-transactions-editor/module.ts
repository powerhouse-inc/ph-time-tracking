/**
 * WARNING: DO NOT EDIT
 * This file is auto-generated and updated by codegen
 */
import type { EditorModule } from "document-model";
import type {
  AccountTransactionsAction,
  AccountTransactionsDocument,
} from "document-models/account-transactions";
import { lazy } from "react";

/** Document editor module for the "powerhouse/account-transactions" document type */
export const AccountTransactions: EditorModule<
  AccountTransactionsDocument,
  AccountTransactionsAction
> = {
  Component: lazy(() => import("./editor.js")),
  documentTypes: ["powerhouse/account-transactions"],
  config: {
    id: "powerhouse-account-transactions-editor",
    name: "Account Transactions",
  },
};
