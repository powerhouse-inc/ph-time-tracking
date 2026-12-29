import { ChevronRight, Download } from "lucide-react";
import type { TimeEntry } from "document-models/timesheet";
import { useMemo, useState } from "react";
import { Bars, Donut, percent } from "../components/charts.js";
import { EntryDialog } from "../components/entry-dialog.js";
import { RangePicker, ReportFilters } from "../components/report-filters.js";
import { Dot, EmptyState, PageHeader, Segments } from "../components/ui.js";
import {
  barsOf,
  csvOf,
  formatAmount,
  groupsOf,
  NO_FILTERS,
  PRESETS,
  select,
  sumOf,
  type Group,
  type Grouping,
  type Row,
} from "../lib/report.js";
import {
  useCanManage,
  useMe,
  useMyTime,
  useRows,
  useWorkspace,
} from "../lib/space.js";
import {
  addDays,
  dayName,
  formatDuration,
  formatTimeOfDay,
  localDayKey,
} from "../lib/time.js";

const VIEWS = [
  ["summary", "Summary"],
  ["detailed", "Detailed"],
] as const;

export default function ReportsPage() {
  const all = useRows();
  const canManage = useCanManage();
  const { currency } = useWorkspace();
  const [view, setView] = useState<"summary" | "detailed">("summary");
  const [range, setRange] = useState(() =>
    PRESETS.find((p) => p.name === "This week")!.range(new Date()),
  );
  const [filters, setFilters] = useState(NO_FILTERS);
  const rows = useMemo(
    () => select(all, range, filters),
    [all, range, filters],
  );
  // What the time is worth is for the people who set the rates.
  const money = canManage ? currency : undefined;

  const download = () => {
    const first = localDayKey(range.from);
    const last = localDayKey(addDays(range.to, -1));
    const url = URL.createObjectURL(
      // The mark at the start tells spreadsheets that the letters are Unicode.
      new Blob(["\uFEFF", csvOf(rows, money)], { type: "text/csv" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `time-${first}-to-${last}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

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
          onClick={download}
        >
          <Download size={16} /> CSV
        </button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <RangePicker range={range} onPick={setRange} />
        <ReportFilters rows={all} filters={filters} onChange={setFilters} />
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
              <Breakdown rows={rows} money={money} />
            </>
          ) : (
            <Entries key={rows[0]!.id} rows={rows} money={money} />
          )}
        </>
      )}
    </>
  );
}

/** The currency amounts are shown in; undefined for someone who doesn't see them. */
type Money = { money: string | undefined };

function Stats({ rows, money }: { rows: readonly Row[] } & Money) {
  const { seconds, billable, amount } = sumOf(rows);
  const days = new Set(rows.map((row) => localDayKey(new Date(row.start))));
  const stats = [
    ["Total", formatDuration(seconds)],
    ["Billable", `${formatDuration(billable)} · ${percent(billable, seconds)}`],
    ...(money ? [["Amount", formatAmount(amount, money)]] : []),
    ["Average per day worked", formatDuration(seconds / days.size)],
  ];
  return (
    <dl className="tt-card mb-4 grid grid-cols-2 gap-x-4 gap-y-3 p-4 md:flex! md:justify-between!">
      {stats.map(([name, value]) => (
        <div key={name}>
          <dt className="text-xs text-tt-muted">{name}</dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const GROUPINGS: readonly (readonly [Grouping, string])[] = [
  ["project", "Project"],
  ["client", "Client"],
  ["person", "Person"],
  ["description", "Description"],
];

/** What a group opens into. */
const WITHIN: Record<Grouping, Grouping> = {
  project: "description",
  client: "project",
  person: "project",
  description: "person",
};

function Breakdown({ rows, money }: { rows: readonly Row[] } & Money) {
  const canManage = useCanManage();
  const [by, setBy] = useState<Grouping>("project");
  const groups = groupsOf(rows, by);
  const { seconds } = sumOf(rows);
  return (
    <section className="tt-card" aria-label="Where the time went">
      <div className="border-b border-tt-line p-3">
        <Segments
          label="Group by"
          options={GROUPINGS.filter(([key]) => canManage || key !== "person")}
          value={by}
          onPick={setBy}
        />
      </div>
      <div className="grid items-start md:grid-cols-[16rem_1fr]!">
        <div className="p-5">
          <Donut groups={groups} seconds={seconds} />
        </div>
        <div className="min-w-0 overflow-x-auto md:border-l! md:border-tt-line!">
          <table className="tt-table">
            <thead>
              <tr>
                <th>{GROUPINGS.find(([key]) => key === by)![1]}</th>
                <th data-number>Time</th>
                <th data-number>Share</th>
                {money && <th data-number>Amount</th>}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <GroupRows
                  key={`${by} ${group.key}`}
                  group={group}
                  within={WITHIN[by]}
                  whole={seconds}
                  money={money}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function GroupRows({
  group,
  within,
  whole,
  money,
}: { group: Group; within: Grouping; whole: number } & Money) {
  const [open, setOpen] = useState(false);
  const numbers = ({ seconds, amount }: Group) => (
    <>
      <td data-number>{formatDuration(seconds)}</td>
      <td data-number className="text-tt-muted">
        {percent(seconds, whole)}
      </td>
      {money && <td data-number>{formatAmount(amount, money)}</td>}
    </>
  );
  return (
    <>
      <tr>
        <td className="px-2! py-1.5!">
          <button
            type="button"
            className="flex min-h-8 w-full min-w-40 items-center gap-2 rounded-md px-1 text-left font-medium hover:bg-tt-hover!"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <ChevronRight
              size={16}
              className={`flex-none text-tt-muted ${open ? "rotate-90" : ""}`}
            />
            <Dot color={group.color} />
            {group.name}
          </button>
        </td>
        {numbers(group)}
      </tr>
      {open &&
        groupsOf(group.rows, within).map((part) => (
          <tr key={part.key} className="bg-tt-page">
            <td className="pl-14!">{part.name}</td>
            {numbers(part)}
          </tr>
        ))}
    </>
  );
}

const PER_PAGE = 50;

/** Every entry of the report; a person's own can be changed from here. */
function Entries({ rows, money }: { rows: readonly Row[] } & Money) {
  const me = useMe();
  const { log } = useMyTime();
  const canManage = useCanManage();
  const [shown, setShown] = useState(PER_PAGE);
  const [editing, setEditing] = useState<TimeEntry>();
  return (
    <>
      <div className="tt-card overflow-x-auto">
        <table className="tt-table">
          <thead>
            <tr>
              <th>Entry</th>
              {canManage && <th>Person</th>}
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
                    {log && row.owner === me?.address ? (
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
                  {canManage && <td>{row.person}</td>}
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
