import { addDays } from "../time.js";
import { DAY_MINUTES } from "./time.js";

interface Span {
  id: string;
  start: string;
  end: string;
}

/** The part of an entry that falls on one day, and its place beside others. */
export interface Block<T extends Span> {
  entry: T;
  /** Minutes since the day's midnight. */
  from: number;
  to: number;
  lane: number;
  lanes: number;
  /** Whether the entry itself starts, or ends, on this day. */
  starts: boolean;
  ends: boolean;
}

const minutesOn = (at: Date) => at.getHours() * 60 + at.getMinutes();
/** A shorter entry still takes this much room, so two of them don't cover each other. */
const SHOWN_MINUTES = 25;

/**
 * A day's entries as blocks. An entry over midnight shows on both days, and
 * entries at the same time share the width side by side.
 */
export function layoutDay<T extends Span>(
  entries: readonly T[],
  day: Date,
): Block<T>[] {
  const midnight = new Date(day);
  midnight.setHours(0, 0, 0, 0);
  const next = addDays(midnight, 1);
  const blocks = entries
    .flatMap((entry): Block<T>[] => {
      const start = new Date(entry.start);
      const end = new Date(entry.end);
      const touches =
        start < next && (end > midnight || (start >= midnight && start < next));
      if (!touches) return [];
      const starts = start >= midnight;
      const ends = end <= next;
      return [
        {
          entry,
          from: starts ? minutesOn(start) : 0,
          to: end < next ? minutesOn(end) : DAY_MINUTES,
          lane: 0,
          lanes: 1,
          starts,
          ends,
        },
      ];
    })
    .sort((a, b) => a.from - b.from || b.to - a.to);

  let group: Block<T>[] = [];
  let groupEnd = -1;
  const close = () => {
    const lanes = Math.max(0, ...group.map((b) => b.lane)) + 1;
    for (const block of group) block.lanes = lanes;
    group = [];
  };
  for (const block of blocks) {
    if (block.from >= groupEnd) {
      close();
      groupEnd = -1;
    }
    const taken = new Set(
      group.filter((b) => shownEnd(b) > block.from).map((b) => b.lane),
    );
    while (taken.has(block.lane)) block.lane++;
    group.push(block);
    groupEnd = Math.max(groupEnd, shownEnd(block));
  }
  close();
  return blocks;
}

const shownEnd = (block: { from: number; to: number }) =>
  Math.max(block.to, block.from + SHOWN_MINUTES);

export type Grip = "move" | "start" | "end";

/**
 * An entry after a drag by some days and minutes: moved whole, or with one end
 * pulled, never past its other end.
 */
export function dragged(
  span: { start: string; end: string },
  grip: Grip,
  days: number,
  minutes: number,
): { start: string; end: string } {
  const shift = (iso: string) => {
    const at = addDays(new Date(iso), days);
    at.setMinutes(at.getMinutes() + minutes);
    return at;
  };
  if (grip === "move") {
    const start = shift(span.start);
    const length =
      new Date(span.end).getTime() - new Date(span.start).getTime();
    return {
      start: start.toISOString(),
      end: new Date(start.getTime() + length).toISOString(),
    };
  }
  // One that is shorter already stays as short: a pull never makes it longer
  // the other way.
  const least = Math.min(
    15 * 60_000,
    new Date(span.end).getTime() - new Date(span.start).getTime(),
  );
  if (grip === "start") {
    const latest = new Date(span.end).getTime() - least;
    const start = Math.min(shift(span.start).getTime(), latest);
    return { start: new Date(start).toISOString(), end: span.end };
  }
  const earliest = new Date(span.start).getTime() + least;
  const end = Math.max(shift(span.end).getTime(), earliest);
  return { start: span.start, end: new Date(end).toISOString() };
}
