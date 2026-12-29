import { isZone, parseDuration, type Span } from "./time.js";

export interface TogglFile {
  name: string;
  text: string;
}

interface Source {
  file: string;
  line: number;
}

export interface TogglRow extends Source, Span {
  name: string;
  email: string;
  client: string;
  project: string;
  description: string;
  billable: boolean;
  tags: string[];
}

export type DateOrder = "day" | "month";

/** Keep the first physical line of each record, including after a quoted newline. */
function* records(text: string) {
  let line = 1;
  let first = 1;
  let cells: string[] = [];
  let value = "";
  let quoted = false;
  let closed = false;
  let invalid = false;
  for (let i = text.startsWith("\uFEFF") ? 1 : 0; i <= text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (quoted) {
        quoted = false;
        closed = true;
      } else if (!value && !closed) quoted = true;
      else invalid = true;
      continue;
    }
    const newline = c === "\n" || c === "\r";
    if (newline) line++;
    if (i === text.length || (!quoted && (c === "," || newline))) {
      cells.push(value);
      value = "";
      closed = false;
      if (c === ",") continue;
      if (invalid || quoted || cells.some((cell) => cell.trim()))
        yield { line: first, cells, invalid: invalid || quoted };
      first = line;
      cells = [];
      invalid = false;
    } else {
      if (closed) invalid = true;
      value += c;
    }
    if (c === "\r" && text[i + 1] === "\n") {
      if (quoted) value += "\n";
      i++;
    }
  }
}

const DAY = 86400000;
const unguard = (text: string) => text.replace(/^'(?=[=+@-])/, "");

/**
 * The moments a time can be, the earlier first: none for one that a clock change
 * skips, and two for one that it repeats.
 */
function clockIn(zone: string) {
  const format = new Intl.DateTimeFormat("en", {
    timeZone: zone,
    timeZoneName: "longOffset",
  });
  function offset(at: number) {
    const label = format
      .formatToParts(at)
      .find((part) => part.type === "timeZoneName")!.value;
    if (label === "GMT") return 0;
    const [hours, minutes] = label.slice(4).split(":").map(Number);
    return (label[3] === "-" ? -1 : 1) * (hours * 60 + minutes) * 60000;
  }
  const offsets = new Map<number, number>();
  const on = (day: number) => {
    if (!offsets.has(day)) offsets.set(day, offset(day));
    return offsets.get(day)!;
  };
  return (day: number, time: string): number[] => {
    const match = /^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?\s*(am|pm)?$/i.exec(time);
    if (!match) return [];
    let hour = Number(match[1]);
    if (match[4]) {
      if (hour < 1 || hour > 12) return [];
      hour = (hour % 12) + (match[4].toLowerCase() === "pm" ? 12 : 0);
    }
    if (hour > 23) return [];
    const wall =
      day +
      (hour * 3600 + Number(match[2]) * 60 + Number(match[3] || 0)) * 1000;
    const before = on(day - DAY);
    const after = on(day + 2 * DAY);
    return [...new Set([before, after])]
      .filter((one) => before === after || offset(wall - one) === one)
      .map((one) => wall - one)
      .sort((a, b) => a - b);
  };
}

function dateOf(text: string, order?: DateOrder) {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  const local = /^(\d{1,2})([./-])(\d{1,2})\2(\d{4})$/.exec(text);
  if (!iso && !local) return NaN;
  const monthFirst = order === "month" && (!local || local[2] !== ".");
  const year = Number(iso?.[1] ?? local![4]);
  const month = Number(iso?.[2] ?? local![monthFirst ? 1 : 3]);
  const day = Number(iso?.[3] ?? local![monthFirst ? 3 : 1]);
  const date = Date.UTC(year, month - 1, day);
  return year >= 1000 &&
    month >= 1 &&
    month <= 12 &&
    day > 0 &&
    new Date(date).getUTCDate() === day
    ? date
    : NaN;
}

/** What newer exports call a column, by the name older ones have for it. */
const NEWER: Record<string, string> = {
  user: "member",
  "end date": "stop date",
  "end time": "stop time",
};

/** Why a file has no time entries to take; undefined for one that may have. */
function refusal(columns: ReadonlySet<string>) {
  const has = (...names: string[]) =>
    names.every((name) => columns.has(name) || columns.has(NEWER[name] ?? ""));
  if (has("start date", "start time"))
    return has("duration") || has("end date", "end time")
      ? undefined
      : "This file doesn’t say when the work ended. Export Toggl’s Detailed report with its end or its duration.";
  return has("duration")
    ? "This report has totals only, not when the work was done. Export Toggl’s Detailed report instead of the Summary."
    : "This isn’t Toggl’s Detailed report. Export that one as CSV.";
}

export function readToggl(
  files: readonly TogglFile[],
  zone: string,
  order?: DateOrder,
) {
  const rows: TogglRow[] = [];
  const issues: (Source & { reason: string })[] = [];
  const refused: { file: string; reason: string }[] = [];
  const pending: (Source & { get: (column: string) => string })[] = [];
  const dates = new Set<string>();
  for (const { name: file, text } of files) {
    const lines = records(text);
    const head = lines.next().value;
    if (!head) {
      refused.push({ file, reason: "This file is empty." });
      continue;
    }
    const columns = new Map(
      head.cells.map((cell, i) => [cell.trim().toLowerCase(), i]),
    );
    const reason = refusal(new Set(head.invalid ? [] : columns.keys()));
    if (reason) {
      refused.push({ file, reason });
      continue;
    }
    for (const { line, cells, invalid } of lines) {
      if (invalid || cells.length > head.cells.length) {
        issues.push({
          file,
          line,
          reason: "Check the commas and quotes in this line.",
        });
        continue;
      }
      const get = (column: string) => {
        const cell =
          cells[columns.get(column) ?? columns.get(NEWER[column] ?? "") ?? -1];
        // Newer exports write a dash where there is nothing.
        return !cell || cell.trim() === "-" ? "" : cell;
      };
      dates.add(get("start date").trim());
      dates.add(get("end date").trim());
      pending.push({ file, line, get });
    }
  }

  const days = new Map<string, number>();
  const evidence = new Set<DateOrder>();
  const ambiguous: string[] = [];
  for (const text of dates) {
    const day = dateOf(text, "day");
    const month = dateOf(text, "month");
    if (Object.is(day, month)) days.set(text, day);
    else if (!Number.isFinite(month)) {
      evidence.add("day");
      days.set(text, day);
    } else if (!Number.isFinite(day)) {
      evidence.add("month");
      days.set(text, month);
    } else ambiguous.push(text);
  }
  const needsOrder = ambiguous.length > 0 && evidence.size !== 1;
  if (needsOrder && !order) return { rows, issues, refused, needsOrder };
  const selected = evidence.size === 1 ? [...evidence][0] : order;
  for (const text of ambiguous) days.set(text, dateOf(text, selected));
  const clock = isZone(zone) ? clockIn(zone) : undefined;
  for (const { file, line, get } of pending) {
    const problem = (reason: string) => issues.push({ file, line, reason });
    const at = (which: string) => {
      const date = get(which + " date").trim();
      const day = days.get(date);
      if (day === undefined || !Number.isFinite(day)) return [];
      return clock?.(day, get(which + " time").trim()) ?? [];
    };
    const starts = at("start");
    let start = starts[0];
    if (start === undefined) {
      problem("Check the start date and time in this time zone.");
      continue;
    }
    let end: number;
    const seconds = parseDuration(get("duration"));
    if (get("end date").trim() && get("end time").trim()) {
      const ends = at("end");
      if (ends[0] === undefined) {
        problem("Check the end date and time in this time zone.");
        continue;
      }
      // In the hour that comes twice, the duration tells which one is meant.
      const [fitting] = starts.flatMap((from) =>
        ends
          .filter((to) => to - from === (seconds ?? NaN) * 1000)
          .map((to) => ({ from, to })),
      );
      start = fitting?.from ?? start;
      end = fitting?.to ?? ends[0];
    } else {
      if (
        seconds === null ||
        !Number.isFinite(new Date(start + seconds * 1000).getTime())
      ) {
        problem("Give an end date and time or a valid duration.");
        continue;
      }
      end = start + seconds * 1000;
    }
    if (end < start) {
      problem("The end is before the start.");
      continue;
    }
    if (end === start) {
      problem(
        "This entry has no length. If its timer still runs, stop it in Toggl and export again.",
      );
      continue;
    }
    rows.push({
      file,
      line,
      name: unguard(get("user").trim()),
      email: get("email").trim(),
      client: unguard(get("client").trim()),
      project: unguard(get("project").trim()),
      description: [get("task"), get("description")]
        .map((text) => unguard(text.trim()))
        .filter(Boolean)
        .join(": "),
      billable: /^(yes|true|1)$/i.test(get("billable").trim()),
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
      tags: get("tags")
        .split(",")
        .map((tag) => unguard(tag.trim()))
        .filter(Boolean),
    });
  }
  issues.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return { rows, issues, refused, needsOrder };
}
