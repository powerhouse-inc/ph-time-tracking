/** The time in a space as the queries answer it, from the sums that the app uses, too. */
import { sameAddress } from "../../editors/time-tracking/lib/address.js";
import {
  groupsOf,
  rowsOf,
  sumOf,
  type Row,
  type Sum,
} from "../../editors/time-tracking/lib/report.js";
import { refusal, type Space } from "./space.js";

/** ISO-8601 week label (UTC), e.g. "2026-W24". */
export function isoWeek(iso: string): string {
  const src = new Date(iso);
  const date = new Date(
    Date.UTC(src.getUTCFullYear(), src.getUTCMonth(), src.getUTCDate()),
  );
  const dayNum = (date.getUTCDay() + 6) % 7; // Mon = 0
  date.setUTCDate(date.getUTCDate() - dayNum + 3); // Thursday of this week
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3);
  const week =
    1 +
    Math.round((date.getTime() - firstThursday.getTime()) / (7 * 86_400_000));
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export interface Asked {
  ownerAddress?: string | null;
  /** The first moment that counts, and the first that doesn't any more. */
  from?: string | null;
  to?: string | null;
}

function momentIn(asked: Asked, name: "from" | "to", open: number): number {
  const text = asked[name];
  if (!text) return open;
  const moment = Date.parse(text);
  if (Number.isNaN(moment))
    throw refusal(
      `“${name}” has to be a day or a time such as 2026-12-29T00:00:00Z.`,
      "BAD_USER_INPUT",
    );
  return moment;
}

/** Entries that start in the range, oldest first. */
export function rowsIn(
  { sheets, workspace }: Pick<Space, "sheets" | "workspace">,
  range: Asked = {},
): Row[] {
  const { ownerAddress } = range;
  const first = momentIn(range, "from", -Infinity);
  const end = momentIn(range, "to", Infinity);
  const asked = sheets.filter(
    ({ state }) =>
      !ownerAddress || sameAddress(state.ownerAddress, ownerAddress),
  );
  return rowsOf(
    asked.map(({ id, state }) => ({ id, ...state })),
    workspace,
  )
    .filter(({ start }) => {
      const at = Date.parse(start);
      return at >= first && at < end;
    })
    .toReversed();
}

/** Days and weeks are in UTC. */
const dayOf = ({ start }: Row) => new Date(start).toISOString().slice(0, 10);

/** A logged entry with the names of its project and client. */
export function entryOf(row: Row) {
  const { id, sheetId, project, client } = row;
  const day = dayOf(row);
  return {
    entryId: `${sheetId}:${id}`,
    timesheetId: sheetId,
    ownerAddress: row.owner || null,
    entryLocalId: id,
    description: row.description,
    projectId: row.projectId ?? null,
    projectName: project?.name ?? null,
    projectColor: project?.color ?? null,
    clientId: client?.id ?? null,
    clientName: client?.name ?? null,
    startTime: row.start,
    endTime: row.end,
    durationSeconds: row.seconds,
    billable: row.billable,
    tags: [...row.tags],
    day,
    week: isoWeek(row.start),
    month: day.slice(0, 7),
    year: Number(day.slice(0, 4)),
  };
}

const told = ({ seconds, billable }: Sum) => ({
  durationSeconds: seconds,
  billableSeconds: billable,
});

export const byDay = (rows: readonly Row[]) =>
  [...Map.groupBy(rows, dayOf)].map(([day, own]) => ({
    day,
    ...told(sumOf(own)),
  }));

export const byProject = (rows: readonly Row[]) =>
  groupsOf(rows, "project").map((group) => ({
    projectId: group.key || null,
    projectName: group.key ? group.name : null,
    color: group.key ? group.color : null,
    ...told(group),
  }));

export const byClient = (rows: readonly Row[]) =>
  groupsOf(rows, "client").map((group) => ({
    clientId: group.key || null,
    clientName: group.key ? group.name : null,
    ...told(group),
  }));

export const byPerson = (
  rows: readonly Row[],
  { members }: Space["workspace"],
) =>
  groupsOf(rows, "person").map((group) => ({
    address: group.key || null,
    // Whoever isn't in the team has an address and no name.
    name:
      members.find((one) => sameAddress(one.address, group.key))?.name ?? null,
    ...told(group),
  }));
