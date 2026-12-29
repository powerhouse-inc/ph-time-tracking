/** What a bot can look up in Time Tracking. */
import {
  formatAmount,
  groupsOf,
  select,
  sumOf,
  NO_FILTERS,
  type Grouping,
  type Row,
} from "../../../editors/time-tracking/lib/report.js";
import {
  formatDuration,
  percent,
} from "../../../editors/time-tracking/lib/time.js";
import { ROLE_NAMES } from "../../../editors/time-tracking/lib/roles.js";
import {
  Refusal,
  type Answer,
  type BotContext,
  type BotTool,
  type Values,
} from "./agreement.js";
import {
  isWorthOpen,
  lookAt,
  named,
  openRows,
  openSheets,
  peopleOf,
  requireOpen,
  sheetTitle,
  somebodyCalled,
  textIn,
  zoneFor,
  type Look,
  type Somebody,
} from "./look.js";
import {
  clockAt,
  DAY,
  dayAfter,
  dayAt,
  momentOf,
  mondayOf,
  withWeekday,
} from "./zone.js";

const MOST_ENTRIES = 100;
const USUAL_ENTRIES = 30;
const MOST_GROUPS = 50;

/** Enough of an entry's id to find it again, and short enough for an AI to copy. */
export const refOf = (id: string): string => id.slice(0, 8);

const FILTERS = {
  person: {
    type: "string",
    description:
      "Whose time, by name. For “I”, “me” or “my” give the name of whoever asks. Leave it out for everybody this chat may see.",
  },
  project: { type: "string", description: "Only this project, by name." },
  client: { type: "string", description: "Only this client, by name." },
  tag: { type: "string", description: "Only entries with this tag." },
  from: {
    type: "string",
    description: "First day, as YYYY-MM-DD. Left out, Monday of this week.",
  },
  to: {
    type: "string",
    description: "Last day, as YYYY-MM-DD, and it counts. Left out, today.",
  },
} as const;

function dayIn(args: Values, name: string): string | undefined {
  const day = textIn(args, name);
  if (!day) return undefined;
  if (!DAY.test(day) || Number.isNaN(Date.parse(day)))
    throw new Refusal(`“${name}” has to be a day such as 2026-12-29.`);
  return day;
}

const answer = (look: Look, rows: readonly Row[], told: object): Answer => ({
  text: JSON.stringify(told),
  documents: [
    { id: look.workspace.id, title: look.workspace.name || "Time Tracking" },
    ...new Map(
      rows.map((row) => [
        row.sheetId,
        { id: row.sheetId, title: sheetTitle(row.person) },
      ]),
    ).values(),
  ],
});

/** The entries that a question is about, and the words for what was asked. */
async function chosen(args: Values, ctx: BotContext) {
  const look = await lookAt(ctx);
  const { projects, clients } = look.workspace;
  const name = textIn(args, "person");
  const person = name ? await somebodyCalled(name, look, ctx) : undefined;
  if (person) requireOpen(look, ctx, person);
  const zone = zoneFor(look, ctx, person);
  const today = dayAt(ctx.now, zone);
  const to = dayIn(args, "to") ?? today;
  const from = dayIn(args, "from") ?? mondayOf(to < today ? to : today);
  if (from > to) throw new Refusal("The first day is after the last one.");
  const [project, client, tag] = ["project", "client", "tag"].map((one) =>
    textIn(args, one),
  );
  const rows = select(
    openRows(look, ctx),
    {
      from: new Date(momentOf(from, "00:00", zone)),
      to: new Date(momentOf(dayAfter(to, 1), "00:00", zone)),
    },
    {
      ...NO_FILTERS,
      people: person ? [person.address] : [],
      projects: project ? [named(projects, project, "project").id] : [],
      clients: client ? [named(clients, client, "client").id] : [],
    },
  ).filter(
    (row) =>
      !tag || row.tags.some((one) => one.toLowerCase() === tag.toLowerCase()),
  );
  return {
    look,
    rows,
    zone,
    told: {
      from: withWeekday(from),
      to: withWeekday(to),
      timeZone: zone,
      today: withWeekday(today),
      whose: person?.name ?? whoseOf(look, ctx),
    },
  };
}

function whoseOf(look: Look, ctx: BotContext): string {
  const seen = openSheets(look, ctx).length;
  return seen === look.workspace.members.length
    ? "everybody"
    : `only those whose time everybody in this chat may see (${seen} of ${look.workspace.members.length} people)`;
}

/** Hours, and their worth where it may be told. */
function sumTold(look: Look, ctx: BotContext, rows: readonly Row[]) {
  const { seconds, billable, amount } = sumOf(rows);
  return {
    time: formatDuration(seconds),
    billable: formatDuration(billable),
    ...(isWorthOpen(look, ctx) &&
      amount > 0 && { worth: formatAmount(amount, look.workspace.currency) }),
  };
}

const overview: BotTool = {
  name: "time_overview",
  reads: true,
  description:
    "Who is in the team, which projects and clients there are, who is tracking time right now, and how much was tracked today and this week. Look here first.",
  parameters: { type: "object", properties: {}, additionalProperties: false },
  async run(_, ctx) {
    const look = await lookAt(ctx);
    const { workspace } = look;
    const zone = zoneFor(look, ctx);
    const today = dayAt(ctx.now, zone);
    const rows = openRows(look, ctx);
    const since = (day: string, some: readonly Row[]) =>
      some.filter(
        (row) => Date.parse(row.start) >= momentOf(day, "00:00", zone),
      );
    const sheets = openSheets(look, ctx);
    const timeOf = (person: Somebody) => {
      const sheet = sheets.find(
        (one) => one.ownerAddress?.toLowerCase() === person.address,
      );
      const own = rows.filter((row) => row.owner === person.address);
      const { running } = sheet ?? {};
      return {
        today: formatDuration(sumOf(since(today, own)).seconds),
        thisWeek: formatDuration(sumOf(since(mondayOf(today), own)).seconds),
        ...(running && {
          tracksNow: {
            description: running.description,
            project: projectName(running.projectId),
            since: `${withWeekday(dayAt(Date.parse(running.start), zone))} ${clockAt(Date.parse(running.start), zone)}`,
            for: formatDuration((ctx.now - Date.parse(running.start)) / 1000),
          },
        }),
      };
    };
    const projectName = (id: string | null | undefined) =>
      workspace.projects.find((one) => one.id === id)?.name ?? null;
    const isActive = ({ status }: { status: string }) => status !== "ARCHIVED";
    const mayTell = (person: Somebody) =>
      sheets.some((one) => one.ownerAddress?.toLowerCase() === person.address);
    return answer(look, rows, {
      space: workspace.name,
      now: `${withWeekday(today)} ${clockAt(ctx.now, zone)}`,
      timeZone: zone,
      team: peopleOf(look)
        .filter((person) => person.isActive)
        .map((person) => ({
          name: person.name,
          role: ROLE_NAMES[
            workspace.members.find(
              (one) => one.address?.toLowerCase() === person.address,
            )!.role
          ],
          ...(mayTell(person)
            ? timeOf(person)
            : { time: "none yet, or not for everybody in this chat" }),
        })),
      projects: workspace.projects.filter(isActive).map((project) => ({
        name: project.name,
        client:
          workspace.clients.find((one) => one.id === project.clientId)?.name ??
          null,
        billable: project.billable,
      })),
      clients: workspace.clients.filter(isActive).map((client) => client.name),
      tags: [...new Set(rows.flatMap((row) => row.tags))].sort().slice(0, 50),
    });
  },
};

const GROUPINGS = [
  "project",
  "client",
  "person",
  "description",
  "day",
  "tag",
] as const;

/** The same hours count for each of an entry's tags. */
function groupedBy(by: string, rows: readonly Row[], zone: string) {
  if (by === "day")
    return [
      ...Map.groupBy(rows.toReversed(), (row) =>
        dayAt(Date.parse(row.start), zone),
      ),
    ].map(([day, own]) => ({ name: withWeekday(day), rows: own }));
  if (by === "tag") {
    const pairs = rows.flatMap((row) =>
      (row.tags.length ? row.tags : ["No tag"]).map((tag) => ({ tag, row })),
    );
    return [...Map.groupBy(pairs, (pair) => pair.tag)]
      .map(([name, own]) => ({ name, rows: own.map((pair) => pair.row) }))
      .sort((a, b) => sumOf(b.rows).seconds - sumOf(a.rows).seconds);
  }
  return groupsOf(rows, by as Grouping);
}

const report: BotTool = {
  name: "time_report",
  reads: true,
  description:
    "Adds up tracked time in a range of days, by project, client, person, description, day or tag. Use it for every question of how much; never add up entries yourself.",
  parameters: {
    type: "object",
    properties: {
      ...FILTERS,
      by: {
        type: "string",
        enum: GROUPINGS,
        description: "What to add up by. Left out, by project.",
      },
    },
    additionalProperties: false,
  },
  async run(args, ctx) {
    const by = textIn(args, "by") ?? "project";
    if (!(GROUPINGS as readonly string[]).includes(by))
      throw new Refusal(`“by” is one of ${GROUPINGS.join(", ")}.`);
    const { look, rows, zone, told } = await chosen(args, ctx);
    const total = sumOf(rows).seconds;
    const groups = groupedBy(by, rows, zone);
    return answer(look, rows, {
      ...told,
      total: sumTold(look, ctx, rows),
      by,
      groups: groups.slice(0, MOST_GROUPS).map((group) => ({
        name: group.name,
        ...sumTold(look, ctx, group.rows),
        share: percent(sumOf(group.rows).seconds, total),
      })),
      isWhole: groups.length <= MOST_GROUPS,
      note: "Hours are h:mm:ss. A timer that still runs isn’t in them.",
    });
  },
};

const entries: BotTool = {
  name: "time_entries",
  reads: true,
  description:
    "Lists single time entries, the newest first, each with a ref that the changes take. Use it to find an entry, or to tell what somebody worked on.",
  parameters: {
    type: "object",
    properties: {
      ...FILTERS,
      search: {
        type: "string",
        description: "Only entries whose description has these words.",
      },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: MOST_ENTRIES,
        description: `How many. Left out, ${USUAL_ENTRIES}.`,
      },
    },
    additionalProperties: false,
  },
  async run(args, ctx) {
    const { look, rows, zone, told } = await chosen(args, ctx);
    const words = textIn(args, "search")?.toLowerCase();
    const found = rows.filter(
      (row) => !words || row.description.toLowerCase().includes(words),
    );
    const { limit } = args;
    const most =
      typeof limit === "number"
        ? Math.min(MOST_ENTRIES, Math.max(1, Math.floor(limit)))
        : USUAL_ENTRIES;
    const shown = found.slice(0, most);
    return answer(look, shown, {
      ...told,
      total: sumTold(look, ctx, found),
      entries: shown.map((row) => ({
        ref: refOf(row.id),
        person: row.person,
        day: withWeekday(dayAt(Date.parse(row.start), zone)),
        from: clockAt(Date.parse(row.start), zone),
        to: clockAt(Date.parse(row.end), zone),
        time: formatDuration(row.seconds),
        description: row.description,
        project: row.project?.name ?? null,
        client: row.client?.name ?? null,
        tags: row.tags,
        billable: row.billable,
      })),
      isWhole: shown.length === found.length,
    });
  },
};

/**
 * Power Chat repeats the reason of a change that can't be made, but takes an
 * error of a tool for a breakdown, and after a few asks it no more. So a tool
 * answers with the reason.
 */
const explaining = (tool: BotTool): BotTool => ({
  ...tool,
  run: (args, ctx) =>
    tool.run(args, ctx).catch((error: unknown) => {
      if (!(error instanceof Refusal)) throw error;
      const { message: refused } = error;
      return { text: JSON.stringify({ refused }), documents: [] };
    }),
});

export const TOOLS: BotTool[] = [overview, report, entries].map(explaining);
