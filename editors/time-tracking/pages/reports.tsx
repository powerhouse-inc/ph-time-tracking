import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Bars } from "../components/charts.js";
import { PdfButton } from "../components/pdf-button.js";
import { Entries } from "../components/report-entries.js";
import { RangePicker, ReportFilters } from "../components/report-filters.js";
import { Breakdown, Stats } from "../components/report-summary.js";
import { EmptyState, PageHeader, Segments } from "../components/ui.js";
import { printedEntries, printedSummary } from "../lib/pdf/printed.js";
import {
  barsOf,
  csvOf,
  NO_FILTERS,
  rangeKey,
  rounded,
  ROUNDINGS,
  select,
  thisWeek,
  type Grouping,
  type Range,
  type Row,
} from "../lib/report.js";
import { useRights, useRows, useWorkspace } from "../lib/space.js";
import { usePathname } from "../nav.js";

const VIEWS = [
  ["summary", "Summary"],
  ["detailed", "Detailed"],
] as const;

export default function ReportsPage() {
  // `/reports/0x…` is the report about one person.
  const [, , person] = usePathname().split("/");
  const all = useRows();
  const { manages } = useRights();
  const { name, currency } = useWorkspace();
  const [view, setView] = useState<"summary" | "detailed">("summary");
  const [by, setBy] = useState<Grouping>("project");
  const [range, setRange] = useState(thisWeek);
  const [filters, setFilters] = useState(
    person ? { ...NO_FILTERS, people: [person] } : NO_FILTERS,
  );
  const [minutes, setMinutes] = useState(0);
  const rows = useMemo(
    () => rounded(select(all, range, filters), minutes),
    [all, range, filters, minutes],
  );
  // What the time is worth is for the people who set the rates.
  const money = manages ? currency : undefined;

  return (
    <>
      <PageHeader title="Reports">
        <Segments
          label="Report"
          options={VIEWS}
          value={view}
          onPick={setView}
        />
        <button
          type="button"
          className="tt-btn-ghost"
          disabled={rows.length === 0}
          onClick={() => saveCsv(rows, range, money)}
        >
          <Download size={16} /> CSV
        </button>
        <PdfButton
          disabled={rows.length === 0}
          report={() => {
            const report =
              view === "summary"
                ? printedSummary(name, rows, range, by, money)
                : printedEntries(name, rows, range, money);
            const note = `Each entry is rounded to ${minutes} minutes.`;
            return minutes
              ? { ...report, about: [...report.about, note] }
              : report;
          }}
        />
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <RangePicker range={range} onPick={setRange} />
        <ReportFilters rows={all} filters={filters} onChange={setFilters} />
        <select
          className="tt-input"
          aria-label="Rounding"
          title="Rounding of each entry"
          value={minutes}
          onChange={(event) => setMinutes(Number(event.target.value))}
        >
          {ROUNDINGS.map((one) => (
            <option key={one} value={one}>
              {one ? `Rounded to ${one} min` : "Not rounded"}
            </option>
          ))}
        </select>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No time in this report">
          <p>Choose another period, or fewer filters.</p>
        </EmptyState>
      ) : (
        <>
          <Stats rows={rows} money={money} />
          {view === "summary" ? (
            <>
              <section
                className="tt-card mb-4 p-4"
                aria-label="Time over the period"
              >
                <Bars bars={barsOf(rows, range)} />
              </section>
              <Breakdown rows={rows} by={by} onGroup={setBy} money={money} />
            </>
          ) : (
            <Entries rows={rows} money={money} />
          )}
        </>
      )}
    </>
  );
}

function saveCsv(rows: readonly Row[], range: Range, money?: string) {
  const url = URL.createObjectURL(
    // The mark at the start tells spreadsheets that the letters are Unicode.
    new Blob(["\uFEFF", csvOf(rows, money)], { type: "text/csv" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `time-${rangeKey(range)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
