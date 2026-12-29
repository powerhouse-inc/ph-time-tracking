import { useSetPHAppConfig } from "@powerhousedao/reactor-browser";
import type { EditorProps } from "document-model";
import { Suspense } from "react";
import { AppShell } from "./components/app-shell.js";
import { Toaster } from "./components/toaster.js";
import { editorConfig } from "./config.js";
import { AccessGate, Notice } from "./data/access-gate.js";
import { DriveDataProvider } from "./data/drive-data.js";
import { ProfileProvider } from "./lib/use-profiles.js";

/** The app's root. It stays when a document of the drive is opened: the app is how those are read. */
export default function Editor({ document }: EditorProps) {
  useSetPHAppConfig(editorConfig);
  if (!document) return null;
  const driveId = document.header.id;
  return (
    <div className="tt-app">
      <AccessGate driveId={driveId}>
        <Suspense fallback={<Notice title="Loading your time…" />}>
          <DriveDataProvider driveId={driveId}>
            <ProfileProvider>
              <AppShell />
            </ProfileProvider>
          </DriveDataProvider>
        </Suspense>
      </AccessGate>
      <Toaster />
    </div>
  );
}
