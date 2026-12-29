/**
 * WARNING: DO NOT EDIT
 * This file is auto-generated and updated by codegen
 */
import type { EditorModule } from "document-model";
import type {
  LeadFunnelAction,
  LeadFunnelDocument,
} from "document-models/lead-funnel";
import { lazy } from "react";

/** Document editor module for the "crm/lead-funnel" document type */
export const LeadFunnelBoard: EditorModule<
  LeadFunnelDocument,
  LeadFunnelAction
> = {
  Component: lazy(() => import("./editor.js")),
  documentTypes: ["crm/lead-funnel"],
  config: {
    id: "lead-funnel-board",
    name: "Lead Funnel Board",
  },
};
