import { useSetPHAppConfig } from "@powerhousedao/reactor-browser";
import type { EditorProps } from "document-model";
import { Suspense } from "react";
import { AppShell } from "./components/app-shell.js";
import { Toaster } from "./components/toasts.js";
import { editorConfig } from "./config.js";
import { AccessGate, Notice } from "./data/access-gate.js";
import { DriveDataProvider } from "./data/drive-data.js";

/** The app's root. `children` is the editor of a document that is open. */
export default function Editor({ document, children }: EditorProps) {
  useSetPHAppConfig(editorConfig);
  if (!document) return null;
  const driveId = document.header.id;
  return (
    <div className="ops-app">
      <AccessGate driveId={driveId}>
        <Suspense fallback={<Notice title="Loading your space…" />}>
          <DriveDataProvider driveId={driveId}>
            <AppShell>{children}</AppShell>
          </DriveDataProvider>
        </Suspense>
      </AccessGate>
      <Toaster />
    </div>
  );
}
