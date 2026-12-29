/**
 * WARNING: DO NOT EDIT
 * This file is auto-generated and updated by codegen
 */
import type { EditorModule } from "document-model";
import type {
  AccountsAction,
  AccountsDocument,
} from "document-models/accounts";
import { lazy } from "react";

/** Document editor module for the "powerhouse/accounts" document type */
export const Accounts: EditorModule<AccountsDocument, AccountsAction> = {
  Component: lazy(() => import("./editor.js")),
  documentTypes: ["powerhouse/accounts"],
  config: {
    id: "powerhouse-accounts-editor",
    name: "Accounts",
  },
};
