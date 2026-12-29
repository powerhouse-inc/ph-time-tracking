import type { TimeEntry } from "document-models/timesheet";
import type { Project } from "document-models/timetracking-workspace";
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
import { changed, isEmpty } from "../../lib/changed.js";
import { NEUTRAL } from "../../lib/colors.js";
import { useProjectOf } from "../../lib/space.js";
import {
  dayOf,
  formatDuration,
  formatTimeOfDay,
  localDayKey,
  totalSeconds,
  type Span,
} from "../../lib/time.js";

const AXIS = "4rem";
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
/** A pointer that moves less than this was a click. */
const CLICK_SLACK = 4;

interface Drag {
  kind: "move" | "new";
  entry: TimeEntry;
}

/** One day or a week as columns of hours: click or drag to add, drag to move, pull an edge to resize. */
export function TimeGrid({
  days,
  entries,
  runningId,
  now,
  onOpen,
  onAdd,
  onChange,
}: {
  days: Date[];
  entries: readonly TimeEntry[];
  /** The live timer's entry, which can't be moved. */
  runningId: string | undefined;
  now: number;
  onOpen: (entry: TimeEntry) => void;
  /** Undefined for someone who may only look. */
  onAdd?: (span: Span) => void;
  onChange?: (id: string, span: Partial<Span>) => Promise<unknown>;
}) {
  const projectOf = useProjectOf();
  const scroller = useRef<HTMLDivElement>(null);
  const columns = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag>();
  // Of the last press: Safari calls the click after a tap a mouse's.
  const pointer = useRef("");
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  const [opening] = useState(() =>
    Math.min(
      DEFAULT_WORK_START * 60,
      ...days.flatMap((day) => layoutDay(entries, day).map((b) => b.from)),
    ),
  );
  useLayoutEffect(() => {
    if (scroller.current)
      scroller.current.scrollTop = Math.max(
        0,
        minutesToY(opening) - HOUR_HEIGHT / 2,
      );
  }, [opening]);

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

  /** The span between two points of a day. */
  const spanOn = (day: Date, a: number, b: number): Span => ({
    start: atMinutes(day, Math.min(a, b)).toISOString(),
    end: atMinutes(day, Math.max(a, b)).toISOString(),
  });
  /** Where a new entry begins that is made at a height; an hour fits after it. */
  const beginAt = (y: number) =>
    Math.min(yToMinutes(y - HOUR_HEIGHT / 8), DAY_MINUTES - 60);
  const addHour = (day: Date, y: number) =>
    onAdd?.(spanOn(day, beginAt(y), beginAt(y) + 60));

  /** Follows the pointer until it is let go; a finger scrolls instead, so only a mouse or pen drags. */
  const follow = (
    down: ReactPointerEvent,
    steps: {
      at: (event: PointerEvent) => Drag;
      click: () => void;
      drop: (entry: TimeEntry) => unknown;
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
      window.removeEventListener("pointercancel", cancel);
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
    const cancel = () => {
      end();
      setDrag(undefined);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape);
    stop.current = end;
  };

  const startNew = (event: ReactPointerEvent) => {
    // A finger scrolls; its tap comes as a click.
    if (!onAdd || event.button !== 0 || event.pointerType === "touch") return;
    const from = pointAt(event);
    const day = days[from.column]!;
    const first = beginAt(from.y);
    event.preventDefault();
    follow(event, {
      click: () => addHour(day, from.y),
      at: (moved) => {
        const to = yToMinutes(pointAt(moved).y);
        const span = spanOn(day, first, to === first ? first + 15 : to);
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

  const startMove = (
    event: ReactPointerEvent,
    entry: TimeEntry,
    grip: Grip,
  ) => {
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
      drop: ({ id, start, end }) => {
        const patch = changed<Span>(entry, { start, end });
        return isEmpty(patch) ? undefined : onChange(id, patch);
      },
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
    <div ref={scroller} className="h-full overflow-y-auto">
      <div
        className="sticky top-0 z-20 grid border-b border-tt-line bg-tt-surface"
        style={{ gridTemplateColumns: `${AXIS} minmax(0, 1fr)` }}
      >
        <span />
        <div className="grid" style={template}>
          {days.map((day) => {
            const total = totalSeconds(
              entries.filter((e) => dayOf(e) === localDayKey(day)),
            );
            return (
              <div
                key={localDayKey(day)}
                aria-current={isToday(day) ? "date" : undefined}
                className={`flex flex-wrap items-center justify-center gap-x-2 border-l border-tt-line/60 px-1 py-2 text-xs ${
                  isToday(day) ? "text-tt-accent" : "text-tt-muted"
                }`}
              >
                <span className="text-xl font-semibold tabular-nums md:text-2xl!">
                  {day.getDate()}
                </span>
                <span className="flex flex-col">
                  <span className="font-semibold uppercase">
                    {day.toLocaleDateString([], { weekday: "short" })}
                  </span>
                  <span className="hidden text-[11px] text-tt-muted tabular-nums sm:inline!">
                    {formatDuration(total)}
                  </span>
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
              className="absolute right-2 -translate-y-1/2 text-[11px] text-tt-muted tabular-nums"
              style={{ top: hour * HOUR_HEIGHT }}
            >
              {formatTimeOfDay(atMinutes(days[0]!, hour * 60).toISOString())}
            </span>
          ))}
        </div>
        <div
          ref={columns}
          className="relative grid"
          style={{ ...template, height: 24 * HOUR_HEIGHT }}
          onPointerDownCapture={(event) => {
            pointer.current = event.pointerType;
          }}
          onPointerDown={startNew}
          onClick={(event) => {
            if (pointer.current !== "touch") return;
            const { column, y } = pointAt(event);
            addHour(days[column]!, y);
          }}
        >
          {days.map((day) => (
            <div
              key={localDayKey(day)}
              className={`tt-hours relative border-l border-tt-line/60 ${
                isToday(day) ? "bg-tt-accent/[0.04]" : ""
              }`}
              style={{ backgroundSize: `100% ${HOUR_HEIGHT}px` }}
            >
              {layoutDay(shown, day).map((block) => {
                const movable = !!onChange && block.entry.id !== runningId;
                return (
                  <EntryBlock
                    key={block.entry.id}
                    block={block}
                    project={projectOf(block.entry)}
                    running={block.entry.id === runningId}
                    dragging={block.entry.id === drag?.entry.id}
                    movable={movable}
                    onClick={(byKey) => {
                      // The grid tells a mouse's click from a drag.
                      if (!movable || byKey || pointer.current === "touch")
                        onOpen(block.entry);
                    }}
                    onGrip={(event, grip) =>
                      startMove(event, block.entry, grip)
                    }
                  />
                );
              })}
              {isToday(day) && (
                <div
                  className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-tt-bad"
                  style={{ top: minutesToY(nowMinutes) }}
                >
                  <span className="absolute -left-1 -top-1 size-2.5 rounded-full bg-tt-bad" />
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
  onClick,
  onGrip,
}: {
  block: Block<TimeEntry>;
  project: Project | undefined;
  running: boolean;
  dragging: boolean;
  movable: boolean;
  onClick: (byKey: boolean) => void;
  onGrip: (event: ReactPointerEvent, grip: Grip) => void;
}) {
  const { entry, from, to, lane, lanes } = block;
  const height = Math.max(22, minutesToY(to - from) - 1);
  const name = entry.description || "No description";
  const color = project?.color ?? NEUTRAL;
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
        className={`tt-entry ${movable ? "cursor-grab" : ""}`}
        style={{
          borderColor: `color-mix(in srgb, ${color} 60%, var(--color-tt-surface))`,
          background: `color-mix(in srgb, ${color} 20%, var(--color-tt-surface))`,
        }}
        title={`${name}\n${project?.name ?? "No project"} · ${time}`}
        onPointerDown={(event) => onGrip(event, "move")}
        onClick={(event) => {
          event.stopPropagation();
          onClick(event.detail === 0);
        }}
      >
        <span className="block truncate font-semibold">
          {running && (
            <span className="mr-1 inline-block size-1.5 rounded-full bg-tt-bad align-middle" />
          )}
          {name}
        </span>
        {height > 34 && (
          <span className="block truncate text-tt-muted tabular-nums">
            {time}
          </span>
        )}
        {height > 50 && project && (
          <span className="block truncate text-tt-muted">{project.name}</span>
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
