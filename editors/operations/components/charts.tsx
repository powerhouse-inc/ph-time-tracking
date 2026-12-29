import { formatDurationShort } from "../lib/time.js";
import { Dot } from "./ui.js";

/** Hours a day: the full bar is all of them, the coloured part is billable. */
export function DayBars({
  days,
}: {
  days: { day: Date; seconds: number; billable: number }[];
}) {
  const most = Math.max(1, ...days.map((day) => day.seconds));
  const few = days.length <= 7;
  return (
    <>
      <ol className="flex h-44 items-stretch gap-1">
        {days.map(({ day, seconds, billable }) => (
          <li
            key={day.getTime()}
            className="flex min-w-0 flex-1 flex-col justify-end gap-1 text-center text-xs text-ops-mist-300"
            title={`${day.toDateString()}: ${formatDurationShort(seconds)}, ${formatDurationShort(billable)} billable`}
          >
            {few && seconds > 0 && (
              <span className="truncate tabular-nums">
                {formatDurationShort(seconds)}
              </span>
            )}
            <span className="mx-auto flex min-h-0 w-full max-w-12 flex-1 items-end">
              <span
                className="flex w-full items-end overflow-hidden rounded-t bg-ops-ink-500"
                style={{ height: `${(seconds / most) * 100}%` }}
              >
                <span
                  className="w-full bg-ops-magenta"
                  style={{
                    height: `${seconds && (billable / seconds) * 100}%`,
                  }}
                />
              </span>
            </span>
            <span>
              {few
                ? day.toLocaleDateString("en-US", { weekday: "short" })
                : day.getDate() % 5 === 0 || day.getDate() === 1
                  ? day.getDate()
                  : "\u00a0"}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex gap-4 text-xs text-ops-mist-300">
        <span className="flex items-center gap-1.5">
          <Dot color="var(--color-ops-magenta)" /> Billable
        </span>
        <span className="flex items-center gap-1.5">
          <Dot color="var(--color-ops-ink-500)" /> Not billable
        </span>
      </p>
    </>
  );
}

export interface Share {
  key: string;
  label: string;
  color: string;
  seconds: number;
}

export function Shares({
  title,
  shares,
  total,
}: {
  title: string;
  shares: Share[];
  total: number;
}) {
  return (
    <section className="ops-card self-start p-4">
      <h2 className="mb-3 text-sm font-semibold text-ops-mist-100">{title}</h2>
      <ul className="flex flex-col gap-3">
        {shares.map(({ key, label, color, seconds }) => {
          const percent = total ? Math.round((seconds / total) * 100) : 0;
          return (
            <li key={key} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
              <span className="min-w-0 truncate text-ops-mist-100">
                {label}
              </span>
              <span className="text-ops-mist-300 tabular-nums">
                {formatDurationShort(seconds)} · {percent}%
              </span>
              <span className="col-span-2 h-2 overflow-hidden rounded-full bg-ops-ink-700">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${percent}%`, background: color }}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
