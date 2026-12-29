import type { EditorModule } from "document-model";
import { lazy } from "react";

/** The Operations app: it opens a drive as the team's shared space. */
export const Operations: EditorModule = {
  Component: lazy(() => import("./editor.js")),
  documentTypes: ["powerhouse/document-drive"],
  config: {
    id: "operations",
    name: "Operations",
  },
};
