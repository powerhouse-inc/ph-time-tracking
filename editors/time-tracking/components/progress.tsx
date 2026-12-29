import { formatDuration, percent } from "../lib/time.js";

/** Time worked, with how much of the plan it is where there is one. */
export function Progress({
  seconds,
  planned,
  limit = false,
}: {
  seconds: number;
  planned: number | null | undefined;
  /** More than planned is a warning, as for a project's estimate. */
  limit?: boolean;
}) {
  if (!planned)
    return <span className="tabular-nums">{formatDuration(seconds)}</span>;
  const over = limit && seconds > planned;
  return (
    <span className="flex min-w-36 flex-col gap-1">
      <span className="flex items-baseline justify-between gap-2 tabular-nums">
        {formatDuration(seconds)}
        <span
          className={`text-xs ${over ? "font-semibold text-tt-bad" : "text-tt-muted"}`}
        >
          {percent(seconds, planned)} of {Math.round(planned / 360) / 10} h
        </span>
      </span>
      <span className="h-1.5 overflow-hidden rounded-full bg-tt-line">
        <span
          className={`block h-full rounded-full ${over ? "bg-tt-bad" : "bg-tt-pink"}`}
          style={{ width: `${Math.min(100, (seconds / planned) * 100)}%` }}
        />
      </span>
    </span>
  );
}
