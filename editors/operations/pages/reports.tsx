import { useMemo, useState } from "react";
import { DayBars, type Share, Shares } from "../components/charts.js";
import { EmptyState, PageHeader, Stat } from "../components/ui.js";
import { sameAddress } from "../lib/address.js";
import { useAuth } from "../lib/auth.js";
import { useMyRole, useTimesheets, useWorkspace } from "../lib/hooks.js";
import { runsTheSpace } from "../lib/modules.js";
import {
  addDays,
  durationSeconds,
  formatDurationShort,
  startOfWeek,
} from "../lib/time.js";

type Period = "week" | "last" | "month" | "all";
const PERIODS: { key: Period; label: string }[] = [
  { key: "week", label: "This week" },
  { key: "last", label: "Last week" },
  { key: "month", label: "This month" },
  { key: "all", label: "All" },
];

/** First day of the period and the first day after it; null for all of it. */
function daysOf(period: Period): [Date, Date] | null {
  const week = startOfWeek();
  if (period === "week") return [week, addDays(week, 7)];
  if (period === "last") return [addDays(week, -7), week];
  if (period === "all") return null;
  const now = new Date();
  return [
    new Date(now.getFullYear(), now.getMonth(), 1),
    new Date(now.getFullYear(), now.getMonth() + 1, 1),
  ];
}

const secondsOf = (entries: readonly { start: string; end: string }[]) =>
  entries.reduce((sum, e) => sum + durationSeconds(e.start, e.end), 0);

export default function ReportsPage() {
  const { user } = useAuth();
  const canSeeTeam = runsTheSpace(useMyRole(user?.address));
  const { data: sheets } = useTimesheets();
  const { data: workspace } = useWorkspace();
  const [team, setTeam] = useState(false);
  const [period, setPeriod] = useState<Period>("week");
  const everyone = team && canSeeTeam;
  const days = daysOf(period);
  const [from, to] = days?.map((day) => day.getTime()) ?? [-Infinity, Infinity];

  const entries = useMemo(
    () =>
      sheets
        .filter((s) => everyone || sameAddress(s.ownerAddress, user?.address))
        .flatMap((sheet) =>
          sheet.entries.map((entry) => ({
            ...entry,
            owner: sheet.ownerAddress,
          })),
        )
        .filter(({ start }) => {
          const at = Date.parse(start);
          return at >= from && at < to;
        }),
    [sheets, everyone, user?.address, from, to],
  );

  const total = secondsOf(entries);
  const billable = secondsOf(entries.filter((entry) => entry.billable));
  const worked = new Set(
    entries.map((entry) => new Date(entry.start).toDateString()),
  ).size;

  const shares = (
    keyOf: (entry: (typeof entries)[number]) => string,
    describe: (key: string) => { label: string; color: string },
  ): Share[] =>
    Object.entries(Object.groupBy(entries, keyOf))
      .map(([key, some = []]) => ({
        key,
        ...describe(key),
        seconds: secondsOf(some),
      }))
      .sort((a, b) => b.seconds - a.seconds);
  const byProject = shares(
    (entry) => entry.projectId ?? "",
    (id) => {
      const project = workspace?.projects.find((p) => p.localId === id);
      return {
        label: project?.name ?? "No project",
        color: project?.color ?? "#6b7280",
      };
    },
  );
  const byPerson = shares(
    (entry) => entry.owner?.toLowerCase() ?? "",
    (address) => ({
      label:
        workspace?.members.find((m) => sameAddress(m.address, address))?.name ??
        "Someone else",
      color: "var(--color-ops-magenta)",
    }),
  );

  const columns = days
    ? Array.from(
        { length: Math.round((days[1].getTime() - days[0].getTime()) / 864e5) },
        (_, index) => {
          const day = addDays(days[0], index);
          const own = entries.filter(
            (e) => new Date(e.start).toDateString() === day.toDateString(),
          );
          return {
            day,
            seconds: secondsOf(own),
            billable: secondsOf(own.filter((entry) => entry.billable)),
          };
        },
      )
    : [];

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Where the time goes."
        action={
          <div className="flex flex-wrap gap-2">
            {canSeeTeam && (
              <div
                className="ops-segments"
                role="group"
                aria-label="Whose time"
              >
                {[false, true].map((all) => (
                  <button
                    key={`${all}`}
                    type="button"
                    aria-pressed={team === all}
                    onClick={() => setTeam(all)}
                  >
                    {all ? "Team" : "Mine"}
                  </button>
                ))}
              </div>
            )}
            <div className="ops-segments" role="group" aria-label="Period">
              {PERIODS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={period === key}
                  onClick={() => setPeriod(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        }
      />
      {entries.length === 0 ? (
        <EmptyState>
          {everyone ? "Nobody logged" : "You logged no"} time in this period.
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3!">
            <Stat label="Total" value={formatDurationShort(total)} />
            <Stat
              label="Billable"
              value={formatDurationShort(billable)}
              hint={`${total ? Math.round((billable / total) * 100) : 0}% of the total`}
            />
            <Stat
              label="A day, on average"
              value={formatDurationShort(total / worked)}
              hint={`${worked} with hours`}
            />
          </div>
          {columns.length > 0 && (
            <section className="ops-card mt-4 p-4">
              <h2 className="mb-3 text-sm font-semibold text-ops-mist-100">
                By day
              </h2>
              <DayBars days={columns} />
            </section>
          )}
          <div className="mt-4 grid gap-4 lg:grid-cols-2!">
            <Shares title="By project" shares={byProject} total={total} />
            {everyone && (
              <Shares title="By person" shares={byPerson} total={total} />
            )}
          </div>
        </>
      )}
    </>
  );
}
