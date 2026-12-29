/**
 * What an AI may read of the documents themselves, when another app reads them
 * directly: the same as the tools tell, and no wallet address.
 */
import { Refusal, type BotContext, type StoredRecord } from "./agreement.js";
import {
  isWorthOpen,
  lookAt,
  openRows,
  openSheets,
  peopleOf,
  type Look,
} from "./look.js";

type Cleaned = Pick<StoredRecord, "id" | "name" | "state">;

function setupOf(look: Look, ctx: BotContext): Cleaned {
  const { workspace } = look;
  const isPaid = isWorthOpen(look, ctx);
  return {
    id: workspace.id,
    name: workspace.name || "Time Tracking",
    state: {
      name: workspace.name,
      members: workspace.members.map(({ name, role, status }) => ({
        name,
        role,
        status,
      })),
      clients: workspace.clients.map(({ name, status }) => ({ name, status })),
      projects: workspace.projects.map((project) => ({
        name: project.name,
        client:
          workspace.clients.find((one) => one.id === project.clientId)?.name ??
          null,
        billable: project.billable,
        status: project.status,
        ...(isPaid && {
          hourlyRate: project.hourlyRate ?? null,
          currency: workspace.currency,
        }),
      })),
    },
  };
}

export async function clean(
  records: readonly StoredRecord[],
  ctx: BotContext,
): Promise<Cleaned[]> {
  let look: Look;
  try {
    look = await lookAt(ctx);
  } catch (error) {
    if (error instanceof Refusal) return [];
    throw error;
  }
  const rows = Map.groupBy(openRows(look, ctx), (row) => row.sheetId);
  const people = new Map(peopleOf(look).map((one) => [one.address, one.name]));
  const sheets = openSheets(look, ctx).map((sheet): Cleaned => {
    const person = people.get(sheet.ownerAddress?.toLowerCase() ?? "");
    return {
      id: sheet.id,
      name: person ? `Timesheet of ${person}` : "Timesheet",
      state: {
        person: person ?? null,
        timeZone: sheet.timeZone ?? null,
        entries: (rows.get(sheet.id) ?? []).map((row) => ({
          start: row.start,
          end: row.end,
          description: row.description,
          project: row.project?.name ?? null,
          client: row.client?.name ?? null,
          tags: row.tags,
          billable: row.billable,
        })),
        running: sheet.running
          ? {
              start: sheet.running.start,
              description: sheet.running.description,
            }
          : null,
      },
    };
  });
  const known = new Map(
    [setupOf(look, ctx), ...sheets].map((one) => [one.id, one]),
  );
  return records.flatMap(({ id }) => known.get(id) ?? []);
}
