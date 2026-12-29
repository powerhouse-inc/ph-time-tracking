/** Tracking time from outside the app: a person's own, or anybody's for an admin. */
import type { SchemaBuilder } from "@powerhousedao/reactor-api";
import { ph } from "document-model";
import { randomUUID } from "node:crypto";
import { Timesheet } from "../../document-models/timesheet/index.js";
import { changeTime, newWork } from "./changes.js";
import type { TimeTrackingSubgraph } from "./index.js";
import { refusal } from "./space.js";

const required = { required: true } as const;

const Change = ph.object("TimetrackingChange", {
  fields: {
    timesheetId: ph.ID(required),
    entryLocalId: ph.ID(required),
  },
});

const { actions } = Timesheet;

export function changeEntries(schema: SchemaBuilder<TimeTrackingSubgraph>) {
  const whose = {
    driveId: ph.ID(required),
    ownerAddress: ph.String({
      description: "Whose time it is; the caller’s own when it is left out.",
    }),
    askedBy: ph.String({
      description: "The address of whoever asked the bot that calls.",
    }),
    through: ph.String({ description: "By what means, for the webhooks." }),
  };
  const details = {
    description: ph.String(),
    projectId: ph.ID(),
    billable: ph.Boolean({ description: "Left out, as the project is." }),
    tags: ph.list(ph.String(required)),
  };
  const type = ph.ref(Change, required);
  return [
    schema.mutation("tt_startTimer", {
      description: "Starts a timer. One that runs is stopped and kept.",
      args: { ...whose, ...details, start: ph.String() },
      type,
      resolve: async ({ args, request, subgraph }) => {
        const id = randomUUID();
        const start = args.start ?? new Date().toISOString();
        const sheet = await changeTime(
          subgraph,
          request,
          args,
          (now, known) => [
            ...(now?.running ? [actions.stopTimer({ end: start })] : []),
            actions.startTimer({ id, start, ...newWork(known(args)) }),
          ],
        );
        return { timesheetId: sheet.id, entryLocalId: id };
      },
    }),
    schema.mutation("tt_stopTimer", {
      args: { ...whose, end: ph.String() },
      type,
      resolve: async ({ args, request, subgraph }) => {
        const end = args.end ?? new Date().toISOString();
        let id = "";
        const sheet = await changeTime(subgraph, request, args, (now) => {
          if (!now?.running) throw refusal("No timer runs.", "NO_TIMER");
          id = now.running.id;
          return [actions.stopTimer({ end })];
        });
        return { timesheetId: sheet.id, entryLocalId: id };
      },
    }),
    schema.mutation("tt_addEntry", {
      args: {
        ...whose,
        ...details,
        start: ph.String(required),
        end: ph.String(required),
      },
      type,
      resolve: async ({ args, request, subgraph }) => {
        const id = randomUUID();
        const { start, end } = args;
        const sheet = await changeTime(subgraph, request, args, (_, known) => [
          actions.addEntry({ id, start, end, ...newWork(known(args)) }),
        ]);
        return { timesheetId: sheet.id, entryLocalId: id };
      },
    }),
    schema.mutation("tt_updateEntry", {
      description: "What is left out stays as it is.",
      args: {
        ...whose,
        ...details,
        entryLocalId: ph.ID(required),
        start: ph.String(),
        end: ph.String(),
      },
      type,
      resolve: async ({ args, request, subgraph }) => {
        const { entryLocalId: id, start, end } = args;
        const sheet = await changeTime(subgraph, request, args, (_, known) => [
          actions.updateEntry({
            id,
            ...known(args),
            ...(start && { start }),
            ...(end && { end }),
          }),
        ]);
        return { timesheetId: sheet.id, entryLocalId: id };
      },
    }),
    schema.mutation("tt_deleteEntry", {
      args: { ...whose, entryLocalId: ph.ID(required) },
      type,
      resolve: async ({ args, request, subgraph }) => {
        const { entryLocalId: id } = args;
        const sheet = await changeTime(subgraph, request, args, () => [
          actions.deleteEntry({ id }),
        ]);
        return { timesheetId: sheet.id, entryLocalId: id };
      },
    }),
  ];
}
