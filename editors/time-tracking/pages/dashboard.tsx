import { ChevronRight, FileText, Plus, Square } from "lucide-react";
import { useMemo, useState } from "react";
import { Bars } from "../components/charts.js";
import { EntryDialog } from "../components/entry-dialog.js";
import { PdfButton } from "../components/pdf-button.js";
import { Progress } from "../components/progress.js";
import { RangePicker } from "../components/report-filters.js";
import { Stats } from "../components/report-summary.js";
import { Avatar } from "../components/avatar.js";
import { Dot, PageHeader } from "../components/ui.js";
import { NEUTRAL } from "../lib/colors.js";
import { printedTeam } from "../lib/pdf/printed.js";
import { barsOf, formatAmount, groupsOf, thisWeek } from "../lib/report.js";
import { ROLE_NAMES } from "../lib/roles.js";
import {
  useLogOf,
  useProjectOf,
  useRights,
  useRows,
  useSheets,
  useWorkspace,
} from "../lib/space.js";
import { teamTime, type PersonTime } from "../lib/team.js";
import {
  dayName,
  formatDuration,
  formatTimeOfDay,
  localDayKey,
  percent,
  secondsOf,
} from "../lib/time.js";
import { useBusy } from "../lib/use-busy.js";
import { useNow } from "../lib/use-now.js";
import { Link } from "../nav.js";

/** The whole team in one place: who works now, and what everybody worked. */
export default function DashboardPage() {
  const workspace = useWorkspace();
  const sheets = useSheets();
  const rows = useRows();
  const { controls } = useRights();
  const [range, setRange] = useState(thisWeek);
  const now = useNow(60_000);
  const people = useMemo(
    () => teamTime(workspace, sheets, rows, range, new Date(now)),
    [workspace, sheets, rows, range, now],
  );
  const working = people.filter((person) => person.running);
  const inPeriod = people.flatMap((person) => person.rows);

  return (
    <>
      <PageHeader title="Dashboard">
        <RangePicker range={range} onPick={setRange} />
        <PdfButton
          report={() =>
            printedTeam(workspace.name, people, range, workspace.currency)
          }
        />
        {controls && (
          <Link href="/team" className="tt-btn-ghost">
            Manage team
          </Link>
        )}
      </PageHeader>
      <section className="tt-card mb-4 p-4" aria-label="Working now">
        <h2 className={`font-semibold ${working.length ? "mb-3" : ""}`}>
          {working.length
            ? `Working now · ${working.length} of ${people.length}`
            : "Nobody has a timer running"}
        </h2>
        {working.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2! xl:grid-cols-3!">
            {working.map((person) => (
              <WorkingNow key={person.address} person={person} />
            ))}
          </ul>
        )}
      </section>
      <Stats rows={inPeriod} money={workspace.currency} />
      <section className="tt-card mb-4 p-4" aria-label="The team's time">
        <Bars bars={barsOf(inPeriod, range)} />
      </section>
      <div className="tt-card overflow-x-auto">
        <table className="tt-table">
          <thead>
            <tr>
              <th>Person</th>
              <th className="tt-wide">Last at work</th>
              <th data-number>Today</th>
              <th className="md:w-56!">Time in the period</th>
              <th data-number className="tt-wide">
                Billable
              </th>
              <th data-number>Amount</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <PersonRows
                key={person.member?.id ?? person.address}
                person={person}
              />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Someone's running timer; an admin can stop one that was forgotten. */
function WorkingNow({ person }: { person: PersonTime }) {
  const projectOf = useProjectOf();
  const now = useNow(1000);
  const log = useLogOf()(person, person.sheetId);
  const [busy, run] = useBusy();
  const { running, name } = person;
  if (!running) return null;
  const project = projectOf(running);
  return (
    <li className="flex items-center gap-3 rounded-lg bg-tt-hover px-3 py-2.5">
      <Avatar address={person.address} name={name} size={34} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">
          {name} · {running.description || "No description"}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-tt-muted">
          <Dot color={project?.color ?? NEUTRAL} />
          <span className="truncate">{project?.name ?? "No project"}</span>
        </span>
      </span>
      <span className="font-semibold tabular-nums">
        {formatDuration(
          secondsOf({
            start: running.start,
            end: new Date(now).toISOString(),
          }),
        )}
      </span>
      {log && (
        <button
          type="button"
          className="tt-icon-btn"
          aria-label={`Stop the timer of ${name}`}
          title={`Stop the timer of ${name}`}
          disabled={busy}
          onClick={() => run(log.stop)}
        >
          <Square size={14} fill="currentColor" />
        </button>
      )}
    </li>
  );
}

const COLUMNS = 6;

/** A person's line, which opens into their projects and days. */
function PersonRows({ person }: { person: PersonTime }) {
  const { currency } = useWorkspace();
  const [open, setOpen] = useState(false);
  const { name, member, seconds, billable, amount, planned, lastEnd } = person;
  return (
    <>
      <tr>
        <td className="px-2! py-1.5!">
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-md px-1 text-left hover:bg-tt-hover!"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <ChevronRight
              size={16}
              className={`flex-none text-tt-muted ${open ? "rotate-90" : ""}`}
            />
            <Avatar address={person.address} name={name} />
            <span className="min-w-0">
              <span className="block truncate font-medium">{name}</span>
              <span className="block text-xs text-tt-muted">
                {!member
                  ? "Not in the team"
                  : member.status === "ARCHIVED"
                    ? "Archived"
                    : ROLE_NAMES[member.role]}
              </span>
            </span>
          </button>
        </td>
        <td className="tt-wide whitespace-nowrap text-tt-muted">
          {person.running ? (
            <span className="font-medium text-tt-good">Working now</span>
          ) : lastEnd ? (
            `${dayName(localDayKey(new Date(lastEnd)))}, ${formatTimeOfDay(lastEnd)}`
          ) : (
            "No time yet"
          )}
        </td>
        <td data-number>{formatDuration(person.today)}</td>
        <td>
          <Progress seconds={seconds} planned={planned} />
        </td>
        <td data-number className="tt-wide">
          {percent(billable, seconds)}
        </td>
        <td data-number>{formatAmount(amount, currency)}</td>
      </tr>
      {open && (
        <tr className="bg-tt-page">
          <td colSpan={COLUMNS}>
            <PersonDetails person={person} />
          </td>
        </tr>
      )}
    </>
  );
}

function PersonDetails({ person }: { person: PersonTime }) {
  const log = useLogOf()(person, person.sheetId);
  const [adding, setAdding] = useState(false);
  const { address, name, rows, seconds } = person;
  if (!address)
    return (
      <p className="py-2 text-tt-muted">
        {name} has no wallet address yet, so their time can’t be found.
      </p>
    );
  return (
    <div className="flex flex-col gap-3 py-1 pl-6">
      {rows.length === 0 && (
        <p className="text-tt-muted">No time in this period.</p>
      )}
      <ul className="flex max-w-xl flex-col gap-1.5">
        {groupsOf(rows, "project").map((project) => (
          <li key={project.key} className="flex items-center gap-2.5">
            <Dot color={project.color} />
            <span className="min-w-0 flex-1 truncate">{project.name}</span>
            <span className="tabular-nums">
              {formatDuration(project.seconds)}
            </span>
            <span className="w-10 text-right text-tt-muted tabular-nums">
              {percent(project.seconds, seconds)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Link href={`/reports/${address}`} className="tt-btn-ghost">
          <FileText size={16} /> Full report
        </Link>
        {log && (
          <button
            type="button"
            className="tt-btn-ghost"
            onClick={() => setAdding(true)}
          >
            <Plus size={16} /> Add time for {name}
          </button>
        )}
      </div>
      {adding && log && (
        <EntryDialog log={log} onClose={() => setAdding(false)} />
      )}
    </div>
  );
}
