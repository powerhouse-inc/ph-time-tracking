import { useState } from "react";
import { formatAmount, type Row } from "../lib/report.js";
import { useLogOf, useRights } from "../lib/space.js";
import {
  dayName,
  formatDuration,
  formatTimeOfDay,
  localDayKey,
} from "../lib/time.js";
import { EntryDialog } from "./entry-dialog.js";
import type { Money } from "./report-summary.js";
import { Dot } from "./ui.js";

const PER_PAGE = 50;

/** Every entry of the report; those the person may change open for that. */
export function Entries({ rows, money }: { rows: readonly Row[] } & Money) {
  const { manages } = useRights();
  const logOf = useLogOf();
  const [shown, setShown] = useState(PER_PAGE);
  const [editing, setEditing] = useState<Row>();
  const logOfRow = ({ owner, person, sheetId }: Row) =>
    logOf({ address: owner, name: person }, sheetId);
  const log = editing && logOfRow(editing);
  return (
    <>
      <div className="tt-card overflow-x-auto">
        <table className="tt-table">
          <thead>
            <tr>
              <th>Entry</th>
              {manages && <th>Person</th>}
              <th>When</th>
              <th data-number>Time</th>
              {money && <th data-number>Amount</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((row) => {
              const name = row.description || "No description";
              return (
                <tr key={`${row.owner} ${row.id}`}>
                  <td className="min-w-52">
                    {logOfRow(row) ? (
                      <button
                        type="button"
                        className="text-left font-medium hover:underline!"
                        onClick={() => setEditing(row)}
                      >
                        {name}
                      </button>
                    ) : (
                      <span className="font-medium">{name}</span>
                    )}
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-tt-muted">
                      {row.project && (
                        <span className="flex items-center gap-1.5">
                          <Dot color={row.project.color} />
                          {row.project.name}
                          {row.client && ` · ${row.client.name}`}
                        </span>
                      )}
                      {row.tags.map((tag) => (
                        <span key={tag}>#{tag}</span>
                      ))}
                    </span>
                  </td>
                  {manages && <td>{row.person}</td>}
                  <td className="whitespace-nowrap text-tt-muted">
                    {dayName(localDayKey(new Date(row.start)))},{" "}
                    {formatTimeOfDay(row.start)} – {formatTimeOfDay(row.end)}
                  </td>
                  <td data-number>{formatDuration(row.seconds)}</td>
                  {money && (
                    <td data-number>
                      {row.billable ? formatAmount(row.amount, money) : "–"}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > shown && (
        <button
          type="button"
          className="tt-btn-ghost mx-auto mt-4 flex!"
          onClick={() => setShown((n) => n + PER_PAGE)}
        >
          Show more ({rows.length - shown} left)
        </button>
      )}
      {editing && log && (
        <EntryDialog
          log={log}
          entry={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
