import type { Bar, Group } from "../lib/report.js";
import { formatDuration, percent } from "../lib/time.js";
import { Dot } from "./ui.js";

const STEPS = [0.25, 0.5, 1, 2, 4, 8, 10, 20, 40, 50, 100, 200, 400, 1000];

/** Hours to draw lines at, from the top down, with room for the longest bar. */
function linesFor(seconds: number): number[] {
  const hours = seconds / 3600;
  const step = STEPS.find((one) => hours / one <= 4) ?? hours / 4;
  const count = Math.max(1, Math.ceil(hours / step));
  return Array.from({ length: count + 1 }, (_, line) => (count - line) * step);
}

/** Time per day, week or month: the pink part is billable. */
export function Bars({ bars }: { bars: readonly Bar[] }) {
  const lines = linesFor(Math.max(...bars.map((bar) => bar.seconds)));
  const most = lines[0]! * 3600;
  const few = bars.length <= 12;
  /** Labels that would run into each other are left out. */
  const every = Math.ceil(bars.length / 12);
  return (
    <>
      <div className="relative h-52 pl-9">
        <div
          aria-hidden
          className="absolute inset-x-0 top-5 bottom-[1.375rem] flex flex-col justify-between"
        >
          {lines.map((hours) => (
            <span
              key={hours}
              className="flex h-0 items-center gap-2 text-[11px] text-tt-muted tabular-nums"
            >
              <span className="w-7 text-right">{hours} h</span>
              <span className="flex-1 border-t border-tt-line" />
            </span>
          ))}
        </div>
        <ol className="relative flex h-full items-stretch gap-1 md:gap-2!">
          {bars.map(({ from, label, seconds, billable }, index) => (
            <li
              key={+from}
              className="flex min-w-0 flex-1 flex-col justify-end gap-1.5 text-center text-[11px] text-tt-muted"
              title={`${from.toDateString()}: ${formatDuration(seconds)}, ${formatDuration(billable)} billable`}
            >
              <span className="mx-auto mt-5 flex min-h-0 w-full max-w-16 flex-1 items-end">
                <span
                  className="relative flex w-full items-end rounded-t bg-tt-bar"
                  style={{ height: `${(seconds / most) * 100}%` }}
                >
                  {few && seconds > 0 && (
                    <span className="absolute inset-x-0 bottom-full hidden tabular-nums md:block!">
                      {formatDuration(seconds)}
                    </span>
                  )}
                  <span
                    className="w-full rounded-t bg-tt-pink"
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
      </div>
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
      {/* Rounded, all of it may come to nothing. */}
      {(seconds > 0 ? groups : []).map((group, index) => {
        const { key, name, color, seconds: own } = group;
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
