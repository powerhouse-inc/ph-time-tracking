import { useMemo, useState } from "react";
import {
  formatAmount,
  trackedLines,
  type TrackedLine,
} from "../../lib/billing.js";
import { localDayKey } from "../../lib/time.js";
import type { RawEntry, WorkspaceProject } from "../../lib/types.js";
import { Field } from "../fields.js";
import { Modal } from "../modal.js";

/**
 * Adds logged hours to a bill, for the days asked about: without them, a second
 * bill would charge the same hours again.
 */
export function TrackedHours({
  entries,
  projects,
  currency,
  billableOnly,
  onAdd,
  onClose,
}: {
  entries: readonly RawEntry[];
  projects: readonly WorkspaceProject[];
  currency: string;
  /** What the "only billable" box starts as. */
  billableOnly: boolean;
  onAdd: (lines: TrackedLine[]) => Promise<unknown>;
  onClose: () => void;
}) {
  const today = new Date();
  const [from, setFrom] = useState(
    localDayKey(new Date(today.getFullYear(), today.getMonth(), 1)),
  );
  const [to, setTo] = useState(localDayKey(today));
  const [billable, setBillable] = useState(billableOnly);
  const [busy, setBusy] = useState(false);
  const lines = useMemo(
    () =>
      trackedLines(
        entries.filter((entry) => {
          const day = localDayKey(new Date(entry.start));
          return day >= from && day <= to && (entry.billable || !billable);
        }),
        projects,
      ),
    [entries, projects, from, to, billable],
  );
  const total = lines.reduce((sum, l) => sum + l.hours * l.rate, 0);

  return (
    <Modal title="Add logged hours" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="From">
            <input
              type="date"
              className="ops-input"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              className="ops-input"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="accent-ops-magenta"
            checked={billable}
            onChange={(e) => setBillable(e.target.checked)}
          />
          Only billable hours
        </label>
        {lines.length === 0 ? (
          <p className="text-ops-mist-300">
            No hours on a project were logged in these days.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-ops-ink-600">
            {lines.map((line) => (
              <li key={line.description} className="flex gap-3 py-2">
                <span className="min-w-0 flex-1 truncate text-ops-mist-100">
                  {line.description}
                </span>
                <span className="whitespace-nowrap tabular-nums">
                  {line.hours} h × {formatAmount(line.rate, currency)}
                </span>
              </li>
            ))}
            <li className="flex justify-between py-2 font-semibold text-ops-mist-100">
              <span>Total</span>
              <span className="tabular-nums">
                {formatAmount(total, currency)}
              </span>
            </li>
          </ul>
        )}
        {lines.some((line) => line.rate === 0) && (
          <p className="text-xs text-ops-mist-300">
            A project without a rate adds 0. Rates are set under Projects.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="ops-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="ops-btn-primary"
            disabled={busy || lines.length === 0}
            onClick={() => {
              setBusy(true);
              void onAdd(lines)
                .then(onClose)
                .finally(() => setBusy(false));
            }}
          >
            Add to the bill
          </button>
        </div>
      </div>
    </Modal>
  );
}
