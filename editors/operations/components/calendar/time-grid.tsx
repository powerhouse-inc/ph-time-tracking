import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  dragged,
  layoutDay,
  type Block,
  type Grip,
} from "../../lib/calendar/layout.js";
import {
  atMinutes,
  DAY_MINUTES,
  DEFAULT_WORK_START,
  HOUR_HEIGHT,
  isToday,
  minutesToY,
  yToMinutes,
} from "../../lib/calendar/time.js";
import {
  durationSeconds,
  formatDurationShort,
  formatTimeOfDay,
  localDayKey,
} from "../../lib/time.js";
import type { RawEntry, WorkspaceProject } from "../../lib/types.js";

const AXIS = "3.25rem";
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
/** A pointer that moves less than this was a click. */
const CLICK_SLACK = 4;

interface Drag {
  kind: "move" | "new";
  entry: RawEntry;
}

/** One day or a week as columns of hours: click or drag to add, drag to move, pull an edge to resize. */
export function TimeGrid({
  days,
  entries,
  runningId,
  projects,
  now,
  onOpen,
  onAdd,
  onChange,
}: {
  days: Date[];
  entries: RawEntry[];
  /** The live timer's entry, which can't be moved. */
  runningId: string | null;
  projects: WorkspaceProject[];
  now: number;
  onOpen: (entry: RawEntry) => void;
  /** Undefined for someone who may only look. */
  onAdd?: (span: { start: string; end: string }) => void;
  onChange?: (
    id: string,
    span: { start: string; end: string },
  ) => Promise<unknown>;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const columns = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag>();
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const earliest = Math.min(
    DEFAULT_WORK_START * 60,
    ...days.flatMap((day) => layoutDay(entries, day).map((b) => b.from)),
  );
  const opening = useRef(earliest);
  useLayoutEffect(() => {
    if (scroller.current)
      scroller.current.scrollTop = Math.max(
        0,
        minutesToY(opening.current) - HOUR_HEIGHT / 2,
      );
  }, []);

  /** The day and minute under the pointer. */
  const pointAt = (event: { clientX: number; clientY: number }) => {
    const box = columns.current!.getBoundingClientRect();
    const column = Math.floor(
      ((event.clientX - box.left) / box.width) * days.length,
    );
    return {
      column: Math.min(days.length - 1, Math.max(0, column)),
      y: event.clientY - box.top,
    };
  };

  /** Follows the pointer until it is let go; a finger scrolls instead, so only a mouse or pen drags. */
  const follow = (
    down: ReactPointerEvent,
    steps: {
      at: (event: PointerEvent) => Drag;
      click: () => void;
      drop: (entry: RawEntry) => unknown;
    },
  ) => {
    stop.current?.();
    let latest: Drag | undefined;
    const move = (event: PointerEvent) => {
      const far =
        Math.abs(event.clientX - down.clientX) > CLICK_SLACK ||
        Math.abs(event.clientY - down.clientY) > CLICK_SLACK;
      if (!latest && !far) return;
      latest = steps.at(event);
      setDrag(latest);
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("keydown", escape);
      stop.current = undefined;
    };
    const up = () => {
      end();
      if (!latest) return steps.click();
      // The block stays where it was dropped until the drive has the change.
      void Promise.resolve(steps.drop(latest.entry)).finally(() =>
        setDrag(undefined),
      );
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      end();
      setDrag(undefined);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", end);
    window.addEventListener("keydown", escape);
    stop.current = end;
  };

  const startNew = (event: ReactPointerEvent) => {
    if (!onAdd || event.button !== 0) return;
    const from = pointAt(event);
    const day = days[from.column]!;
    const spanBetween = (a: number, b: number) => ({
      start: atMinutes(day, Math.min(a, b)).toISOString(),
      end: atMinutes(day, Math.max(a, b)).toISOString(),
    });
    const first = Math.min(
      yToMinutes(from.y - HOUR_HEIGHT / 8),
      DAY_MINUTES - 60,
    );
    const click = () => onAdd(spanBetween(first, first + 60));
    if (event.pointerType === "touch") return;
    event.preventDefault();
    follow(event, {
      click,
      at: (moved) => {
        const to = yToMinutes(pointAt(moved).y);
        const span = spanBetween(first, to === first ? first + 15 : to);
        return {
          kind: "new",
          entry: {
            id: "new",
            description: "New entry",
            projectId: null,
            billable: true,
            tags: [],
            ...span,
          },
        };
      },
      drop: ({ start, end }) => onAdd({ start, end }),
    });
  };

  const startMove = (event: ReactPointerEvent, entry: RawEntry, grip: Grip) => {
    event.stopPropagation();
    if (
      event.button !== 0 ||
      event.pointerType === "touch" ||
      !onChange ||
      entry.id === runningId
    )
      return;
    event.preventDefault();
    const from = pointAt(event);
    follow(event, {
      click: () => onOpen(entry),
      at: (moved) => {
        const to = pointAt(moved);
        const minutes =
          Math.round((((to.y - from.y) / HOUR_HEIGHT) * 60) / 15) * 15;
        return {
          kind: "move",
          entry: {
            ...entry,
            ...dragged(
              entry,
              grip,
              grip === "move" ? to.column - from.column : 0,
              minutes,
            ),
          },
        };
      },
      drop: ({ id, start, end }) =>
        start === entry.start && end === entry.end
          ? undefined
          : onChange(id, { start, end }),
    });
  };

  const shown = drag
    ? [...entries.filter((e) => e.id !== drag.entry.id), drag.entry]
    : entries;
  const template = {
    gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
  };
  const nowDate = new Date(now);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  return (
    <div ref={scroller} className="ops-timegrid">
      <div
        className="sticky top-0 z-20 grid border-b border-ops-ink-600 bg-ops-ink-800"
        style={{ gridTemplateColumns: `${AXIS} minmax(0, 1fr)` }}
      >
        <span />
        <div className="grid" style={template}>
          {days.map((day) => {
            const total = entries
              .filter(
                (e) => localDayKey(new Date(e.start)) === localDayKey(day),
              )
              .reduce((sum, e) => sum + durationSeconds(e.start, e.end), 0);
            return (
              <div
                key={localDayKey(day)}
                aria-current={isToday(day) ? "date" : undefined}
                className={`flex flex-col items-center gap-0.5 border-l border-ops-ink-600/60 py-2 text-xs ${
                  isToday(day) ? "text-ops-magenta" : "text-ops-mist-300"
                }`}
              >
                <span className="font-semibold">
                  {day.toLocaleDateString([], { weekday: "short" })}{" "}
                  {day.getDate()}
                </span>
                <span className="text-[11px] text-ops-mist-400 tabular-nums">
                  {total > 0 ? formatDurationShort(total) : "–"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div
        className="grid"
        style={{ gridTemplateColumns: `${AXIS} minmax(0, 1fr)` }}
      >
        <div className="relative" style={{ height: 24 * HOUR_HEIGHT }}>
          {HOURS.slice(1).map((hour) => (
            <span
              key={hour}
              className="absolute right-2 -translate-y-1/2 text-[11px] text-ops-mist-400 tabular-nums"
              style={{ top: hour * HOUR_HEIGHT }}
            >
              {String(hour).padStart(2, "0")}:00
            </span>
          ))}
        </div>
        <div
          ref={columns}
          className="relative grid"
          style={{ ...template, height: 24 * HOUR_HEIGHT }}
          onPointerDown={startNew}
          onClick={(event) => {
            // A tap: the pointer handlers above leave a finger to scrolling.
            const touch =
              (event.nativeEvent as PointerEvent).pointerType === "touch";
            if (!touch || !onAdd) return;
            const { column, y } = pointAt(event);
            const from = Math.min(
              yToMinutes(y - HOUR_HEIGHT / 8),
              DAY_MINUTES - 60,
            );
            onAdd({
              start: atMinutes(days[column]!, from).toISOString(),
              end: atMinutes(days[column]!, from + 60).toISOString(),
            });
          }}
        >
          {days.map((day) => (
            <div
              key={localDayKey(day)}
              className={`ops-hours relative border-l border-ops-ink-600/60 ${
                isToday(day) ? "bg-ops-magenta/[0.04]" : ""
              }`}
              style={{ backgroundSize: `100% ${HOUR_HEIGHT}px` }}
            >
              {layoutDay(shown, day).map((block) => (
                <EntryBlock
                  key={block.entry.id}
                  block={block}
                  project={projects.find(
                    (p) => p.localId === block.entry.projectId,
                  )}
                  running={block.entry.id === runningId}
                  dragging={block.entry.id === drag?.entry.id}
                  movable={!!onChange && block.entry.id !== runningId}
                  onOpen={() => onOpen(block.entry)}
                  onGrip={(event, grip) => startMove(event, block.entry, grip)}
                />
              ))}
              {isToday(day) && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-ops-bad"
                  style={{ top: minutesToY(nowMinutes) }}
                >
                  <span className="absolute -left-1 -top-1 size-2.5 rounded-full bg-ops-bad" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function EntryBlock({
  block,
  project,
  running,
  dragging,
  movable,
  onOpen,
  onGrip,
}: {
  block: Block<RawEntry>;
  project: WorkspaceProject | undefined;
  running: boolean;
  dragging: boolean;
  movable: boolean;
  onOpen: () => void;
  onGrip: (event: ReactPointerEvent, grip: Grip) => void;
}) {
  const { entry, from, to, lane, lanes } = block;
  const height = Math.max(22, minutesToY(to - from) - 1);
  const color = project?.color ?? "#8a8a99";
  const time = `${formatTimeOfDay(entry.start)}–${
    running ? "now" : formatTimeOfDay(entry.end)
  }`;
  return (
    <div
      className={`absolute px-px ${dragging ? "z-20 opacity-80" : ""}`}
      style={{
        top: minutesToY(from),
        height,
        left: `${(lane / lanes) * 100}%`,
        width: `${100 / lanes}%`,
      }}
    >
      <button
        type="button"
        className={`ops-entry ${movable ? "cursor-grab" : ""}`}
        style={{
          borderColor: color,
          background: `color-mix(in srgb, ${color} 20%, var(--color-ops-ink-800))`,
        }}
        title={`${entry.description}\n${project?.name ?? "No project"} · ${time}`}
        onPointerDown={(event) => onGrip(event, "move")}
        onClick={(event) => {
          event.stopPropagation();
          // A mouse's click is told from a drag by the grid; a key's and a finger's end up here.
          const by = (event.nativeEvent as PointerEvent).pointerType;
          if (!movable || event.detail === 0 || by === "touch") onOpen();
        }}
      >
        <span className="block truncate font-semibold">
          {running && (
            <span className="mr-1 inline-block size-1.5 rounded-full bg-ops-bad align-middle" />
          )}
          {entry.description}
        </span>
        {height > 34 && (
          <span className="block truncate text-ops-mist-300 tabular-nums">
            {time}
          </span>
        )}
        {height > 50 && project && (
          <span className="block truncate text-ops-mist-300">
            {project.name}
          </span>
        )}
      </button>
      {movable && block.starts && height > 30 && (
        <span
          aria-hidden
          className="absolute inset-x-1 top-0 h-1.5 cursor-ns-resize"
          onPointerDown={(event) => onGrip(event, "start")}
        />
      )}
      {movable && block.ends && (
        <span
          aria-hidden
          className="absolute inset-x-1 bottom-0 h-1.5 cursor-ns-resize"
          onPointerDown={(event) => onGrip(event, "end")}
        />
      )}
    </div>
  );
}
