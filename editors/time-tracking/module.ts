import type { EditorModule } from "document-model";
import { lazy } from "react";

/** The Time Tracking app: it opens a drive as a team's shared hours. */
export const TimeTracking: EditorModule = {
  Component: lazy(() => import("./editor.js")),
  documentTypes: ["powerhouse/document-drive"],
  config: {
    id: "ph-time-tracking",
    name: "Time Tracking",
  },
};

// Documents of this app stay on the Switchboard: no copies in the browser.
if (typeof document !== "undefined")
  void import("./from-server.js").then(({ serveFromServer }) =>
    serveFromServer("ph-time-tracking"),
  );
