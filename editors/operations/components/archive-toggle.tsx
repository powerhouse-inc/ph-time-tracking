import { useState } from "react";

/** Archives something, or brings it back; nothing is deleted, so it asks nothing. */
export function ArchiveToggle({
  name,
  status,
  onChange,
}: {
  name: string;
  status: string;
  onChange: (status: "ACTIVE" | "ARCHIVED") => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const archived = status === "ARCHIVED";
  return (
    <button
      type="button"
      className="ops-btn-quiet"
      disabled={busy}
      aria-label={`${archived ? "Restore" : "Archive"} ${name}`}
      onClick={() => {
        setBusy(true);
        void onChange(archived ? "ACTIVE" : "ARCHIVED").finally(() =>
          setBusy(false),
        );
      }}
    >
      {archived ? "Restore" : "Archive"}
    </button>
  );
}
