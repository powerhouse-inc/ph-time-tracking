import type { ReactNode } from "react";
import { useMyTime } from "../lib/space.js";
import {
  formatDuration,
  localDayKey,
  startOfWeek,
  totalSeconds,
} from "../lib/time.js";
import { useNow } from "../lib/use-now.js";
import { Link, usePathname } from "../nav.js";
import { TIME_VIEWS } from "../pages/index.js";

const NAMES = ["List", "Calendar", "Timesheet"];

/** Over each view of a person's own time: which view it is, and how much there is. */
export function TimeHeader({ children }: { children?: ReactNode }) {
  const path = usePathname();
  return (
    <div className="mb-4 flex flex-none flex-wrap items-center gap-x-4 gap-y-2">
      <nav className="tt-segments" aria-label="Views of your time">
        {TIME_VIEWS.map((page, index) => (
          <Link
            key={page.path}
            href={page.path}
            aria-current={page.path === path ? "page" : undefined}
          >
            {NAMES[index]}
          </Link>
        ))}
      </nav>
      {children}
      <Totals />
    </div>
  );
}

function Totals() {
  const { entries, running } = useMyTime();
  const now = new Date(useNow(1000, !!running));
  const all = running
    ? [...entries, { start: running.start, end: now.toISOString() }]
    : entries;
  const today = localDayKey(now);
  const monday = startOfWeek(now);
  const sums = [
    ["Today", all.filter((e) => localDayKey(new Date(e.start)) === today)],
    ["This week", all.filter((e) => new Date(e.start) >= monday)],
  ] as const;
  return (
    <dl className="ml-auto flex gap-4 text-xs text-tt-muted">
      {sums.map(([name, spans]) => (
        <div key={name} className="flex items-baseline gap-1.5">
          <dt>{name}</dt>
          <dd className="text-sm font-bold text-tt-text tabular-nums">
            {formatDuration(totalSeconds(spans))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
