/** Every change the app makes, as actions on the drive's documents. */
import { setDriveIcon } from "@powerhousedao/shared/document-drive";
import type { Action } from "document-model";
import { Timesheet, type TimeEntry } from "document-models/timesheet";
import {
  TimetrackingWorkspace,
  type Client,
  type Member,
  type Project,
  type Role,
} from "document-models/timetracking-workspace";
import { reasonOf } from "../data/access.js";
import { connection } from "../data/connection.js";
import { sameAddress } from "./address.js";
import type { ImportPlan } from "./import.js";
import { readSheets, readWorkspace, type Person, type Sheet } from "./read.js";
import type { Span } from "./time.js";

/**
 * A change the drive did not take. A caller that doesn't catch it leaves it to
 * the app's shell, which shows its message.
 */
export class ChangeRefused extends Error {}

const refuse = (cause: unknown, what?: string): never => {
  throw new ChangeRefused(reasonOf(cause, what), { cause });
};

let last: Promise<unknown> = Promise.resolve();
/**
 * Runs changes one after the other. Leaving a field saves it and the click that
 * left it may stop the timer: those two must arrive in that order. `what`
 * completes “We couldn’t …”.
 */
function inTurn<T>(work: () => Promise<T>, what?: string): Promise<T> {
  const done = last
    .catch(() => undefined)
    .then(work)
    .catch((cause: unknown) => refuse(cause, what));
  last = done;
  return done;
}

const randomId = () => globalThis.crypto.randomUUID();
const now = () => new Date().toISOString();

/* ---- setting up ---- */

const setup = TimetrackingWorkspace.actions;

export const setUpWorkspace = (name: string, admin: Person) =>
  inTurn(async () => {
    const { documents, create, write } = connection();
    if (readWorkspace(await documents())) return;
    const id = await create(
      name,
      TimetrackingWorkspace.documentModel.global.id,
    );
    const me = randomId();
    await write(id, [
      setup.setWorkspaceName({ name }),
      setup.addMember({ id: me, role: "ADMIN", ...admin }),
      setup.updateMember({ id: me, status: "ACTIVE" }),
    ]);
  });

/**
 * The person's timesheet, made at their first entry. The drive is asked as it
 * is now: a view may still show it without a sheet made in another tab.
 */
async function sheetOf({ address, name }: Person): Promise<string> {
  const { documents, create, write } = connection();
  const mine = readSheets(await documents()).find((sheet) =>
    sameAddress(sheet.ownerAddress, address),
  );
  if (mine) return mine.id;
  const id = await create(
    `Timesheet of ${name}`,
    Timesheet.documentModel.global.id,
  );
  await write(id, [Timesheet.actions.setOwner({ ownerAddress: address })]);
  return id;
}

/** Notes where the person works, for whoever tells their days and hours elsewhere. */
export const setTimeZone = (sheetId: string, timeZone: string) =>
  inTurn(() =>
    connection().write(sheetId, [Timesheet.actions.setTimeZone({ timeZone })]),
  );

/** Gives the drive the picture Connect shows for it. */
export const setIcon = (driveId: string, icon: string) =>
  inTurn(() => connection().write(driveId, [setDriveIcon({ icon })]));

/* ---- a person's hours ---- */

export type Details = Pick<
  TimeEntry,
  "description" | "projectId" | "billable" | "tags"
>;

const details = ({ description, projectId, billable, tags }: Details) => ({
  description: description.trim(),
  projectId: projectId ?? null,
  billable,
  tags: [...tags],
});

/** What a timesheet holds when a change to it is due. */
export type Held = Pick<Sheet, "entries" | "running">;

const EMPTY: Held = { entries: [], running: null };
const sheet = Timesheet.actions;

const putOn = (id: string, what: Details, { start, end }: Span) =>
  sheet.addEntry({ id, start, end, ...details(what) });
export const newEntry = (what: Details, span: Span) =>
  putOn(randomId(), what, span);

/** Two clicks within this time are one. */
const DOUBLE_CLICK_MS = 500;

/** How one person's hours are changed. */
export function timeLog(owner: Person, sheetId: string | undefined) {
  const planned = (id: string, plan: (held: Held) => Action[]) =>
    plan(readSheets(connection().held()).find((s) => s.id === id) ?? EMPTY);
  /**
   * Changes the sheet by what is in it with all changes before: a view may not
   * show yet what the last one did. On a server it shows at once and goes out
   * in its order; the first entry has to wait for its sheet to be made.
   */
  const change = async (plan: (held: Held) => Action[]): Promise<void> => {
    const { keep } = connection();
    if (keep && sheetId) {
      const actions = planned(sheetId, plan);
      if (actions.length > 0) await keep(sheetId, actions).catch(refuse);
      return;
    }
    await inTurn(async () => {
      const id = sheetId ?? (await sheetOf(owner));
      const actions = planned(id, plan);
      const { keep: put = connection().write } = connection();
      if (actions.length > 0) await put(id, actions);
    });
  };
  return {
    change,
    /** Starts the timer; one that runs is stopped and kept. */
    start: (what: Details) => {
      const at = now();
      return change(({ running }) => {
        const since = running && Date.parse(at) - Date.parse(running.start);
        if (typeof since === "number" && Math.abs(since) < DOUBLE_CLICK_MS)
          return [];
        return [
          ...(running ? [sheet.stopTimer({ end: at })] : []),
          sheet.startTimer({ id: randomId(), start: at, ...details(what) }),
        ];
      });
    },
    changeRunning: (patch: Partial<Details>) =>
      change(() => [
        sheet.updateTimer({ ...patch, tags: patch.tags?.slice() }),
      ]),
    stop: () => {
      const at = now();
      return change(() => [sheet.stopTimer({ end: at })]);
    },
    discard: () => change(() => [sheet.discardTimer({})]),
    add: (what: Details, span: Span) => change(() => [newEntry(what, span)]),
    /** Changes one entry, or the same thing in several. */
    update: (ids: readonly string[], patch: Partial<Details & Span>) =>
      change(() =>
        ids.map((id) =>
          sheet.updateEntry({ id, ...patch, tags: patch.tags?.slice() }),
        ),
      ),
    /** Gives a tag another name wherever it is, or takes it off. */
    retag: (from: string, to?: string) => {
      const renamed = (tags: readonly string[]) => [
        ...new Set(tags.flatMap((tag) => (tag === from ? (to ?? []) : tag))),
      ];
      return change(({ entries, running }) => [
        ...entries
          .filter(({ tags }) => tags.includes(from))
          .map(({ id, tags }) =>
            sheet.updateEntry({ id, tags: renamed(tags) }),
          ),
        ...(running?.tags.includes(from)
          ? [sheet.updateTimer({ tags: renamed(running.tags) })]
          : []),
      ]);
    },
    remove: (entries: readonly TimeEntry[]) =>
      change(() => entries.map(({ id }) => sheet.deleteEntry({ id }))),
    /** Puts deleted entries back as they were. */
    restore: (entries: readonly TimeEntry[]) =>
      change(() => entries.map((entry) => putOn(entry.id, entry, entry))),
  };
}
export type TimeLog = ReturnType<typeof timeLog>;

/* ---- projects, clients and people ---- */

const changeWorkspace = (id: string, ...actions: Action[]) =>
  inTurn(() => connection().write(id, actions));

export type ProjectValues = Omit<Project, "id" | "status">;

export const workspaceApi = {
  rename: (id: string, name: string) =>
    changeWorkspace(id, setup.setWorkspaceName({ name })),
  setCurrency: (id: string, currency: string) =>
    changeWorkspace(id, setup.setCurrency({ currency })),

  /** Resolves to the new project's id. */
  addProject: async (id: string, values: ProjectValues) => {
    const projectId = randomId();
    await changeWorkspace(id, setup.addProject({ id: projectId, ...values }));
    return projectId;
  },
  updateProject: (
    id: string,
    projectId: string,
    patch: Partial<Omit<Project, "id">>,
  ) => changeWorkspace(id, setup.updateProject({ id: projectId, ...patch })),

  /** Resolves to the new client's id. */
  addClient: async (id: string, name: string) => {
    const clientId = randomId();
    await changeWorkspace(id, setup.addClient({ id: clientId, name }));
    return clientId;
  },
  updateClient: (
    id: string,
    clientId: string,
    patch: Partial<Pick<Client, "name" | "status">>,
  ) => changeWorkspace(id, setup.updateClient({ id: clientId, ...patch })),

  /** Adds someone who can start at once: nothing sends or accepts an invitation. */
  addMember: (
    id: string,
    input: Pick<Member, "name" | "role" | "weeklyHours"> & { address: string },
  ) => {
    const memberId = randomId();
    return changeWorkspace(
      id,
      setup.addMember({ id: memberId, ...input }),
      setup.updateMember({ id: memberId, status: "ACTIVE" }),
    );
  },
  updateMember: (
    id: string,
    memberId: string,
    // Named one by one: an address stays as it was added.
    {
      name,
      status,
      weeklyHours,
    }: Partial<Pick<Member, "name" | "status" | "weeklyHours">>,
  ) =>
    changeWorkspace(
      id,
      setup.updateMember({ id: memberId, name, status, weeklyHours }),
    ),
  setRole: (id: string, memberId: string, role: Role) =>
    changeWorkspace(id, setup.setMemberRole({ id: memberId, role })),
};

/* ---- bringing time over from Toggl ---- */

const BATCH = 500;

export interface ImportResult {
  clients: number;
  projects: number;
  entries: number;
  batches: Batch[];
  /** Sent, but no answer came: these entries may be there or not. */
  unsure?: Batch;
  error?: string;
}
interface Batch {
  sheetId: string;
  ids: string[];
}

/** Keep the confirmed batches for both a retry and Undo. */
export async function importTime(
  plan: ImportPlan,
  progress: (result: ImportResult) => void,
  previous?: ImportResult,
): Promise<ImportResult> {
  const result: ImportResult = {
    clients: previous?.clients ?? 0,
    projects: previous?.projects ?? 0,
    entries: previous?.entries ?? 0,
    batches: [...(previous?.batches ?? [])],
    unsure: previous?.unsure,
  };
  try {
    const drive = connection();
    // The last write may have landed even if its reply never arrived.
    const retry = previous ? await drive.documents() : [];
    const workspace = readWorkspace(retry);
    const sheets = readSheets(retry);
    const turn = (work: () => Promise<void>) =>
      inTurn(async () => {
        if (connection() !== drive) throw new Error("The space changed.");
        await work();
      }, "finish the import");
    for (const kind of ["clients", "projects"] as const) {
      const saved = new Set(workspace?.[kind].map(({ id }) => id));
      while (result[kind] < plan[kind].length) {
        const from = result[kind];
        const end = Math.min(from + BATCH, plan[kind].length);
        const missing = ({ id }: { id: string }) => !saved.has(id);
        const actions =
          kind === "clients"
            ? plan.clients
                .slice(from, end)
                .filter(missing)
                .map((client) => setup.addClient(client))
            : plan.projects
                .slice(from, end)
                .filter(missing)
                .map((project) => setup.addProject(project));
        if (actions.length)
          await turn(() => drive.write(plan.workspaceId, actions));
        result[kind] = end;
        progress({ ...result });
      }
    }
    let skip = result.entries;
    for (const [address, items] of Map.groupBy(
      plan.entries,
      (item) => item.owner.address,
    )) {
      if (skip >= items.length) {
        skip -= items.length;
        continue;
      }
      const held = sheets.find((s) => sameAddress(s.ownerAddress, address));
      const saved = new Set(held?.entries.map(({ id }) => id));
      let sheetId = skip ? result.batches.at(-1)?.sheetId : held?.id;
      for (let i = skip; i < items.length; i += BATCH) {
        const entries = items
          .slice(i, i + BATCH)
          .map(({ entry }) => ({ ...entry, tags: [...entry.tags] }));
        await turn(async () => {
          sheetId ??= await sheetOf(items[0].owner);
          const batch = { sheetId, ids: entries.map(({ id }) => id) };
          result.unsure = batch;
          const missing = entries.filter(({ id }) => !saved.has(id));
          if (missing.length)
            await drive.write(sheetId, [
              sheet.addEntries({ entries: missing }),
            ]);
          result.batches.push(batch);
          result.unsure = undefined;
        });
        result.entries += entries.length;
        progress({ ...result });
      }
      skip = 0;
    }
  } catch (error) {
    result.error = reasonOf(error, "finish the import");
  }
  return result;
}

export async function undoImport(
  result: ImportResult,
  progress: (removed: number) => void,
) {
  const drive = connection();
  let removed = 0;
  const { batches, unsure } = result;
  for (const { sheetId, ids } of unsure ? [...batches, unsure] : batches) {
    await inTurn(async () => {
      if (connection() !== drive) throw new Error("The space changed.");
      await drive.write(sheetId, [sheet.deleteEntries({ ids })]);
    }, "remove all of the entries");
    removed += ids.length;
    progress(removed);
  }
}
