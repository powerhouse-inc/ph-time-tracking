import { useSetPHAppConfig } from "@powerhousedao/reactor-browser";
import type { EditorProps } from "document-model";
import { memo, Suspense } from "react";
import { AppShell } from "./components/app-shell.js";
import { Toaster } from "./components/toaster.js";
import { editorConfig } from "./config.js";
import { AccessGate, Notice } from "./data/access-gate.js";
import { DriveDataProvider } from "./data/drive-data.js";
import { ProfileProvider } from "./lib/use-profiles.js";

/** The app's root. It stays when a document of the drive is opened: the app is how those are read. */
export default function Editor({ document }: EditorProps) {
  useSetPHAppConfig(editorConfig);
  return document ? <TimeTracking driveId={document.header.id} /> : null;
}

/**
 * Connect draws its editor anew with each change of its own copy of the drive,
 * hundreds of times while that copy arrives. The app reads the drive itself,
 * so none of that is news to it.
 */
const TimeTracking = memo(function TimeTracking({
  driveId,
}: {
  driveId: string;
}) {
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
});
