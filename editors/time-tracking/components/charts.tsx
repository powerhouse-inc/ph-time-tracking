import type { Bar, Group } from "../lib/report.js";
import { formatDuration } from "../lib/time.js";
import { Dot } from "./ui.js";

/** Time per day, week or month: the pink part is billable. */
export function Bars({ bars }: { bars: readonly Bar[] }) {
  const most = Math.max(1, ...bars.map((bar) => bar.seconds));
  const few = bars.length <= 12;
  /** Labels that would run into each other are left out. */
  const every = Math.ceil(bars.length / 12);
  return (
    <>
      <ol className="flex h-52 items-stretch gap-1 md:gap-2!">
        {bars.map(({ from, label, seconds, billable }, index) => (
          <li
            key={+from}
            className="flex min-w-0 flex-1 flex-col justify-end gap-1.5 text-center text-[11px] text-tt-muted"
            title={`${from.toDateString()}: ${formatDuration(seconds)}, ${formatDuration(billable)} billable`}
          >
            {few && seconds > 0 && (
              <span className="hidden tabular-nums md:block!">
                {formatDuration(seconds)}
              </span>
            )}
            <span className="mx-auto flex min-h-0 w-full max-w-16 flex-1 items-end border-b border-tt-edge">
              <span
                className="flex w-full items-end overflow-hidden rounded-t bg-tt-bar"
                style={{ height: `${(seconds / most) * 100}%` }}
              >
                <span
                  className="w-full bg-tt-pink"
                  style={{
                    height: `${seconds && (billable / seconds) * 100}%`,
                  }}
                />
              </span>
            </span>
            <span className="h-4 whitespace-nowrap">
              {index % every === 0 && label}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex gap-4 text-xs text-tt-muted">
        <span className="flex items-center gap-1.5">
          <Dot color="var(--color-tt-pink)" /> Billable
        </span>
        <span className="flex items-center gap-1.5">
          <Dot color="var(--color-tt-bar)" /> Not billable
        </span>
      </p>
    </>
  );
}

const RADIUS = 40;
const AROUND = 2 * Math.PI * RADIUS;

/** How the time is shared out, with the total in the middle. */
export function Donut({
  groups,
  seconds,
}: {
  groups: readonly Group[];
  seconds: number;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={groups
        .map((g) => `${g.name}: ${percent(g.seconds, seconds)}`)
        .join(", ")}
      className="mx-auto w-full max-w-56"
    >
      {groups.map(({ key, name, color, seconds: own }, index) => {
        const length = (own / seconds) * AROUND;
        const before = groups
          .slice(0, index)
          .reduce((sum, group) => sum + group.seconds, 0);
        return (
          <circle
            key={key}
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            stroke={color}
            strokeWidth="13"
            strokeDasharray={`${length} ${AROUND - length}`}
            strokeDashoffset={(-before / seconds) * AROUND}
            transform="rotate(-90 50 50)"
          >
            <title>{`${name}: ${formatDuration(own)}`}</title>
          </circle>
        );
      })}
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-tt-text text-[11px] font-bold tabular-nums"
      >
        {formatDuration(seconds)}
      </text>
    </svg>
  );
}

export const percent = (part: number, whole: number): string =>
  `${whole ? Math.round((part / whole) * 100) : 0}%`;
