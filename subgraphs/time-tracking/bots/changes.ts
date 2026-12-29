/**
 * The changes to somebody's time that a bot may propose. A person sees each on a
 * card first; both whoever asked and whoever says yes need the right to it.
 */
import { sameAddress } from "../../../editors/time-tracking/lib/address.js";
import { rowsOf, type Row } from "../../../editors/time-tracking/lib/report.js";
import {
  formatDuration,
  parseDuration,
} from "../../../editors/time-tracking/lib/time.js";
import { mayChange } from "../changes.js";
import {
  Refusal,
  type BotChange,
  type BotContext,
  type CardLine,
  type ChangeContext,
  type Plan,
  type Values,
} from "./agreement.js";
import {
  lookAt,
  named,
  refOf,
  requireOpen,
  sheetTitle,
  somebodyCalled,
  SUBGRAPH,
  textIn,
  zoneFor,
  type Look,
  type Somebody,
} from "./look.js";
import {
  CLOCK,
  clockAt,
  dayAfter,
  dayAt,
  isDay,
  momentOf,
  withWeekday,
} from "./zone.js";

const MOST_SECONDS = 24 * 3600;

const PERSON = {
  type: "string",
  description:
    "Whose time, by name. For “I”, “me” or “my” give the name of whoever asks.",
};
const DETAILS = {
  description: { type: "string", description: "What the work was." },
  project: {
    type: "string",
    description: "The project, by name; “none” for no project.",
  },
  tags: { type: "array", items: { type: "string" }, maxItems: 20 },
  billable: {
    type: "boolean",
    description: "Only when they say so: a project has its own answer.",
  },
};
const WHEN = {
  day: {
    type: "string",
    description:
      "The day it started, as YYYY-MM-DD, in the person’s time zone.",
  },
  from: { type: "string", description: "When it started, as HH:MM." },
  to: { type: "string", description: "When it ended, as HH:MM." },
  duration: {
    type: "string",
    description: "How long it took, instead of “to”, such as 1h 30m.",
  },
};
const ENTRY = {
  type: "string",
  description: "The entry’s ref, from time_entries.",
};

const objectOf = (
  properties: Record<string, object>,
  required: (keyof typeof properties)[],
) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});

/* ---- what a plan is made of ---- */

type Mutation =
  | "tt_startTimer"
  | "tt_stopTimer"
  | "tt_addEntry"
  | "tt_updateEntry"
  | "tt_deleteEntry";

/** All that carrying it out needs. */
interface Todo {
  mutation: Mutation;
  variables: { ownerAddress: string } & Values;
  /** What is told once it is done. */
  done: string;
  sheetTitle: string;
}

interface Whose {
  look: Look;
  person: Somebody;
  zone: string;
  sheetId: string | undefined;
  running: Look["sheets"][number]["running"];
  rows: Row[];
}

async function whoseIn(args: Values, ctx: BotContext): Promise<Whose> {
  const look = await lookAt(ctx);
  const name = textIn(args, "person");
  if (!name) throw new Refusal("Say whose time it is.");
  const person = await somebodyCalled(name, look, ctx);
  if (!person.isActive)
    throw new Refusal(`${person.name} isn’t in the team any more.`);
  requireOpen(look, ctx, person);
  const place = { driveId: ctx.driveId, workspace: look.workspace };
  if (ctx.asker && !(await mayChange(ctx.asker, person.address, place)))
    throw new Refusal(
      `Whoever asked may not change the time of ${person.name}. People change their own time, and admins everybody’s.`,
    );
  const sheets = look.sheets.filter((one) =>
    sameAddress(one.ownerAddress, person.address),
  );
  return {
    look,
    person,
    zone: zoneFor(look, ctx, person),
    sheetId: sheets[0]?.id,
    running: sheets[0]?.running ?? null,
    rows: rowsOf(sheets, look.workspace),
  };
}

const planOf = (
  whose: Whose,
  title: string,
  lines: CardLine[],
  basis: unknown,
  todo: Omit<Todo, "sheetTitle" | "variables"> & { variables: Values },
  { driveId }: BotContext,
): Plan => ({
  title,
  lines: [
    ...lines,
    ...(lines.some(({ label }) => ["From", "To"].includes(label))
      ? [{ label: "Time zone", after: whose.zone }]
      : []),
  ],
  // Without a sheet yet, one is made in the drive.
  touches: [whose.sheetId ?? driveId],
  basis: JSON.stringify([whose.zone, basis]),
  todo: {
    ...todo,
    variables: { ownerAddress: whose.person.address, ...todo.variables },
    sheetTitle: sheetTitle(whose.person.name),
  } satisfies Todo,
});

/** The details that are given: as the API takes them, and as the card shows them. */
function detailsIn(args: Values, { look }: Whose, before?: Row) {
  const { workspace } = look;
  const variables: Values = {};
  const lines: CardLine[] = [];
  const show = (label: string, after: string, now: string | undefined) => {
    if (after !== now)
      lines.push({ label, after, ...(now !== undefined && { before: now }) });
  };
  const description = textIn(args, "description");
  if (description) {
    variables.description = description;
    show("Description", description, before && (before.description || "None"));
  } else if (before && typeof args.description === "string") {
    variables.description = "";
    show("Description", "None", before.description || "None");
  }
  const name = textIn(args, "project");
  if (name) {
    const project = /^(none|no project)$/i.test(name)
      ? undefined
      : named(workspace.projects, name, "project");
    if (project?.status === "ARCHIVED")
      throw new Refusal(`The project ${project.name} is archived.`);
    variables.projectId = project?.id ?? null;
    show(
      "Project",
      project?.name ?? "None",
      before && (before.project?.name ?? "None"),
    );
    if (typeof args.billable !== "boolean")
      show(
        "Billable",
        project?.billable ? "Yes" : "No",
        before && (before.billable ? "Yes" : "No"),
      );
  }
  if (typeof args.billable === "boolean") {
    variables.billable = args.billable;
    show(
      "Billable",
      args.billable ? "Yes" : "No",
      before && (before.billable ? "Yes" : "No"),
    );
  }
  if (Array.isArray(args.tags)) {
    const tags = args.tags.filter(
      (tag): tag is string => typeof tag === "string",
    );
    variables.tags = tags;
    show(
      "Tags",
      tags.join(", ") || "None",
      before && (before.tags.join(", ") || "None"),
    );
  }
  return { variables, lines };
}

/* ---- when ---- */

function clockIn(args: Values, name: string): string | undefined {
  const clock = textIn(args, name);
  if (clock && !CLOCK.test(clock))
    throw new Refusal(`“${name}” has to be a time such as 14:30.`);
  return clock;
}

/** The start and end that are meant; what is left out is as before. */
function spanIn(args: Values, zone: string, now: number, before?: Row) {
  const old = before && {
    start: Date.parse(before.start),
    end: Date.parse(before.end),
  };
  const day = textIn(args, "day") ?? (old && dayAt(old.start, zone));
  const from = clockIn(args, "from") ?? (old && clockAt(old.start, zone));
  if (!day || !isDay(day) || !from)
    throw new Refusal(
      "It needs a day such as 2026-12-29 and a start such as 09:00. Ask for what is missing.",
    );
  const isSameStart =
    old && dayAt(old.start, zone) === day && clockAt(old.start, zone) === from;
  // To the second, unless it moves.
  const start = isSameStart ? old.start : momentOf(day, from, zone);
  const to = clockIn(args, "to");
  const duration = textIn(args, "duration");
  const seconds = duration ? parseDuration(duration) : null;
  if (duration && !seconds)
    throw new Refusal("A duration is written such as 1h 30m, 90m or 1:30.");
  let end: number;
  if (seconds) end = start + seconds * 1000;
  else if (to) {
    const endOn = (on: string) => {
      const moment = momentOf(on, to, zone);
      // To the second as well, unless it moves.
      const isSameEnd =
        old && whenTold(old.end, zone) === whenTold(moment, zone);
      return isSameEnd ? old.end : moment;
    };
    end = endOn(day);
    // Before the minute it starts in, it means the day after.
    if (end < start - (start % 60_000)) end = endOn(dayAfter(day, 1));
  } else if (old)
    // A new start alone makes it longer or shorter; on a new day it moves.
    end =
      day === dayAt(old.start, zone) ? old.end : start + (old.end - old.start);
  else throw new Refusal("It needs an end or a duration. Ask for it.");
  if (end <= start) throw new Refusal("It would end before it starts.");
  if (end - start > MOST_SECONDS * 1000)
    throw new Refusal("An entry has at most 24 hours.");
  if (start > now || (end > now && end !== old?.end))
    throw new Refusal(
      `That hasn’t happened yet: it is ${whenTold(now, zone)} there.`,
    );
  return { start, end };
}

const whenTold = (moment: number, zone: string) =>
  `${withWeekday(dayAt(moment, zone))} ${clockAt(moment, zone)}`;

const lengthOf = ({ start, end }: { start: number; end: number }) =>
  formatDuration((end - start) / 1000);

/** The entry with this ref; of this person only. */
function entryIn(args: Values, { rows, person }: Whose): Row {
  const ref = textIn(args, "entry") ?? "";
  const exact = rows.filter((row) => refOf(row.id) === ref);
  const found =
    exact.length > 0 || ref.length < 8
      ? exact
      : rows.filter((row) => row.id.startsWith(ref));
  if (found.length === 1) return found[0]!;
  throw new Refusal(
    `${person.name} has no entry with that ref. Take it from time_entries.`,
  );
}

const nameOf = (row: { description: string }) =>
  row.description
    ? `“${row.description.slice(0, 60)}”`
    : "an entry without a description";

/* ---- carrying out, and who may ---- */

const typeOf = (name: string, value: unknown) =>
  name === "projectId"
    ? "ID"
    : name === "driveId" || name === "entryLocalId"
      ? "ID!"
      : Array.isArray(value)
        ? "[String!]!"
        : typeof value === "boolean"
          ? "Boolean!"
          : "String!";

async function run(todo: unknown, ctx: ChangeContext) {
  const { mutation, done, sheetTitle: title, ...rest } = todo as Todo;
  const variables = {
    ...rest.variables,
    driveId: ctx.driveId,
    // Whoever asked is the one who did it, as far as the chat says who that is.
    ...(ctx.asker
      ? { askedBy: ctx.asker, through: `the bot ${ctx.by.bot}` }
      : { through: `the bot ${ctx.by.bot}, for ${ctx.by.asker}` }),
  };
  const given = Object.entries(variables);
  const answer = await ctx.change(
    SUBGRAPH,
    `mutation TimeTrackingByBot(${given.map(([name, value]) => `$${name}: ${typeOf(name, value)}`).join(", ")}) {
  ${mutation}(${given.map(([name]) => `${name}: $${name}`).join(", ")}) { timesheetId }
}`,
    variables,
  );
  const { timesheetId } = answer[mutation] as { timesheetId: string };
  return { text: done, documents: [{ id: timesheetId, title }] };
}

async function may(who: string, todo: unknown, ctx: BotContext) {
  const { ownerAddress } = (todo as Todo).variables;
  const { workspace } = await lookAt(ctx);
  return mayChange(who, ownerAddress, { driveId: ctx.driveId, workspace });
}

const change = (one: Omit<BotChange, "run" | "may">): BotChange => ({
  ...one,
  run,
  may,
});

/* ---- the changes ---- */

const startTimer = change({
  name: "time_start_timer",
  label: "Start a timer",
  about:
    "Start tracking time for somebody. A timer that runs is stopped and kept.",
  description:
    "Starts a timer now. One that already runs is stopped and its time is kept.",
  parameters: objectOf({ person: PERSON, ...DETAILS }, ["person"]),
  careful: false,
  async plan(args, ctx) {
    const whose = await whoseIn(args, ctx);
    const { variables, lines } = detailsIn(args, whose);
    const { person, running } = whose;
    return planOf(
      whose,
      `Start a timer for ${person.name}`,
      [
        ...lines,
        { label: "Starts", after: "As soon as it is approved" },
        ...(running
          ? [{ label: "Stops and keeps", after: nameOf(running) }]
          : []),
      ],
      running?.id,
      {
        mutation: "tt_startTimer",
        variables,
        done: `The timer of ${person.name} runs.`,
      },
      ctx,
    );
  },
});

const stopTimer = change({
  name: "time_stop_timer",
  label: "Stop a timer",
  about: "Stop somebody’s running timer and keep its time.",
  description: "Stops the running timer now and keeps its time as an entry.",
  parameters: objectOf({ person: PERSON }, ["person"]),
  careful: false,
  async plan(args, ctx) {
    const whose = await whoseIn(args, ctx);
    const { person, running, zone } = whose;
    if (!running) throw new Refusal(`${person.name} has no running timer.`);
    return planOf(
      whose,
      `Stop the timer of ${person.name}`,
      [
        { label: "Work", after: running.description || "No description" },
        { label: "From", after: whenTold(Date.parse(running.start), zone) },
        { label: "To", after: "As soon as it is approved" },
      ],
      running.id,
      {
        mutation: "tt_stopTimer",
        variables: {},
        done: `The timer of ${person.name} is stopped, and its time is kept.`,
      },
      ctx,
    );
  },
});

const addEntry = change({
  name: "time_add_entry",
  label: "Add time",
  about: "Add time that somebody has already worked.",
  description:
    "Adds time that was worked, with a day, a start, and an end or a duration. For work that has only just ended, count back from now.",
  parameters: objectOf({ person: PERSON, ...WHEN, ...DETAILS }, [
    "person",
    "day",
    "from",
  ]),
  careful: false,
  async plan(args, ctx) {
    const whose = await whoseIn(args, ctx);
    const { person, zone } = whose;
    const span = spanIn(args, zone, ctx.now);
    const { variables, lines } = detailsIn(args, whose);
    return planOf(
      whose,
      `Add ${lengthOf(span)} for ${person.name}`,
      [
        ...lines,
        { label: "From", after: whenTold(span.start, zone) },
        { label: "To", after: whenTold(span.end, zone) },
      ],
      [span, variables],
      {
        mutation: "tt_addEntry",
        variables: {
          ...variables,
          start: new Date(span.start).toISOString(),
          end: new Date(span.end).toISOString(),
        },
        done: `Added ${lengthOf(span)} for ${person.name}.`,
      },
      ctx,
    );
  },
});

const changeEntry = change({
  name: "time_change_entry",
  label: "Change an entry",
  about: "Change what an entry says, its project, or when it was.",
  description:
    "Changes one time entry. Give only what changes. A new “day” moves it; “from”, “to” or “duration” changes when it began, when it ended, or how long it is.",
  parameters: objectOf({ person: PERSON, entry: ENTRY, ...WHEN, ...DETAILS }, [
    "person",
    "entry",
  ]),
  careful: false,
  async plan(args, ctx) {
    const whose = await whoseIn(args, ctx);
    const { person, zone } = whose;
    const row = entryIn(args, whose);
    const { variables, lines } = detailsIn(args, whose, row);
    const was = { start: Date.parse(row.start), end: Date.parse(row.end) };
    const span = Object.keys(WHEN).some((name) => textIn(args, name))
      ? spanIn(args, zone, ctx.now, row)
      : was;
    for (const [key, label] of [
      ["start", "From"],
      ["end", "To"],
    ] as const) {
      if (span[key] === was[key]) continue;
      variables[key] = new Date(span[key]).toISOString();
      lines.push({
        label,
        before: whenTold(was[key], zone),
        after: whenTold(span[key], zone),
      });
    }
    if (lines.length === 0) throw new Refusal("It is like that already.");
    if (lengthOf(span) !== lengthOf(was))
      lines.push({
        label: "Time",
        before: lengthOf(was),
        after: lengthOf(span),
      });
    return planOf(
      whose,
      `Change ${nameOf(row)} of ${person.name}`,
      lines,
      [
        row.id,
        row.start,
        row.end,
        row.description,
        row.projectId,
        row.tags,
        row.billable,
      ],
      {
        mutation: "tt_updateEntry",
        variables: { ...variables, entryLocalId: row.id },
        done: `Changed ${nameOf(row)} of ${person.name}.`,
      },
      ctx,
    );
  },
});

const deleteEntry = change({
  name: "time_delete_entry",
  label: "Delete an entry",
  about: "Delete a time entry for good.",
  description: "Deletes one time entry. It can’t be brought back.",
  parameters: objectOf({ person: PERSON, entry: ENTRY }, ["person", "entry"]),
  careful: true,
  async plan(args, ctx) {
    const whose = await whoseIn(args, ctx);
    const { person, zone } = whose;
    const row = entryIn(args, whose);
    return planOf(
      whose,
      `Delete ${nameOf(row)} of ${person.name}`,
      [
        { label: "From", after: whenTold(Date.parse(row.start), zone) },
        { label: "To", after: whenTold(Date.parse(row.end), zone) },
        {
          label: "Time",
          before: formatDuration(row.seconds),
          after: "Deleted",
        },
      ],
      [row.id, row.start, row.end, row.description],
      {
        mutation: "tt_deleteEntry",
        variables: { entryLocalId: row.id },
        done: `Deleted ${nameOf(row)} of ${person.name}.`,
      },
      ctx,
    );
  },
});

export const CHANGES: BotChange[] = [
  startTimer,
  stopTimer,
  addEntry,
  changeEntry,
  deleteEntry,
];
