import type { TimeEntry } from "document-models/timesheet";
import { NEUTRAL } from "../lib/colors.js";
import { useWorkspace } from "../lib/space.js";
import {
  formatDuration,
  localDayKey,
  percent,
  totalSeconds,
} from "../lib/time.js";
import { ProjectName } from "./ui.js";

/** How the days in sight are shared out between projects, as one bar. */
export function ProjectBar({
  days,
  entries,
}: {
  days: readonly Date[];
  entries: readonly TimeEntry[];
}) {
  const { projects } = useWorkspace();
  const keys = new Set(days.map((day) => localDayKey(day)));
  const shown = entries.filter((e) => keys.has(localDayKey(new Date(e.start))));
  const whole = totalSeconds(shown);
  if (whole === 0) return null;
  const known = new Map(projects.map((project) => [project.id, project]));
  const parts = [
    ...Map.groupBy(shown, (entry) => known.get(entry.projectId ?? "")),
  ]
    .map(([project, own]) => ({
      name: project?.name ?? "No project",
      color: project?.color ?? NEUTRAL,
      seconds: totalSeconds(own),
    }))
    .sort((a, b) => b.seconds - a.seconds);
  return (
    <section
      aria-label="Time by project"
      className="flex flex-none items-center gap-4 border-b border-tt-line px-4 py-2.5 text-xs"
    >
      <strong className="text-sm tabular-nums" title="Time in this period">
        {formatDuration(whole)}
      </strong>
      <ol className="flex min-w-0 flex-1 gap-1">
        {parts.map(({ name, color, seconds }) => (
          <li
            key={name}
            className="min-w-1 overflow-hidden"
            style={{ flex: `${seconds} 1 0` }}
            title={`${name}: ${formatDuration(seconds)}, ${percent(seconds, whole)}`}
          >
            <span className="flex gap-1.5 whitespace-nowrap">
              <ProjectName name={name} color={color} />
              <span className="text-tt-muted">{percent(seconds, whole)}</span>
            </span>
            <span
              className="mt-1 block h-1.5 rounded-full"
              style={{ background: color }}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
