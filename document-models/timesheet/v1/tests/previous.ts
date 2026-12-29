/** The original 1.0.1 reducers, kept independent for replay comparisons. */
import { defineDocumentModelFamily, materialize } from "document-model";
import { timesheetUpgradeManifest } from "../../upgrades/index.js";
import {
  AddEntriesInput,
  AddEntryInput,
  DeleteEntriesInput,
  DeleteEntryInput,
  DiscardTimerInput,
  SetOwnerInput,
  SetTimeZoneInput,
  StartTimerInput,
  StopTimerInput,
  timesheetModel,
  UpdateEntryInput,
  UpdateTimerInput,
} from "../definition.js";
import {
  DuplicateEntryIdError,
  EntryNotFoundError,
  InvalidTimeRangeError,
  NoRunningTimerError,
  TimerAlreadyRunningError,
} from "../errors.js";

interface Details {
  description?: string | null;
  projectId?: string | null;
  billable?: boolean | null;
  tags?: readonly string[] | null;
}

/** Takes over the details that are given; a project given as null is taken off. */
function describe(
  entry: {
    description: string;
    projectId?: string | null;
    billable: boolean;
    tags: string[];
  },
  { description, projectId, billable, tags }: Details,
) {
  if (typeof description === "string") entry.description = description;
  if (projectId !== undefined) entry.projectId = projectId || null;
  if (typeof billable === "boolean") entry.billable = billable;
  if (tags) entry.tags = [...tags];
}

const endsBefore = (end: string, start: string) =>
  Date.parse(end) < Date.parse(start);

export const timesheetTracking = timesheetModel.module("tracking", {
  description: "Time entry tracking and the live timer.",
  operations: (scopes) => ({
    setOwner: scopes.global({
      input: SetOwnerInput,
      reduce(state, input) {
        state.ownerAddress = input.ownerAddress;
      },
    }),
    setTimeZone: scopes.global({
      input: SetTimeZoneInput,
      reduce(state, input) {
        state.timeZone = input.timeZone;
      },
    }),
    startTimer: scopes.global({
      input: StartTimerInput,
      errors: [TimerAlreadyRunningError],
      reduce(state, input) {
        if (state.running) {
          throw new TimerAlreadyRunningError("A timer is already running");
        }
        state.running = {
          id: input.id,
          description: input.description,
          projectId: input.projectId ?? null,
          start: input.start,
          billable: input.billable,
          tags: input.tags,
        };
      },
    }),
    updateTimer: scopes.global({
      input: UpdateTimerInput,
      errors: [
        NoRunningTimerError.describe("There is no running timer to change."),
      ],
      reduce(state, input) {
        if (!state.running) {
          throw new NoRunningTimerError("No timer is running");
        }
        describe(state.running, input);
        if (input.start) state.running.start = input.start;
      },
    }),
    stopTimer: scopes.global({
      input: StopTimerInput,
      errors: [
        NoRunningTimerError.describe("There is no running timer to stop."),
        InvalidTimeRangeError,
      ],
      reduce(state, input) {
        if (!state.running) {
          throw new NoRunningTimerError("No timer is running");
        }
        if (endsBefore(input.end, state.running.start)) {
          throw new InvalidTimeRangeError("End must be after start");
        }
        state.entries.push({
          id: state.running.id,
          description: state.running.description,
          projectId: state.running.projectId ?? null,
          start: state.running.start,
          end: input.end,
          billable: state.running.billable,
          tags: state.running.tags,
        });
        state.running = null;
      },
    }),
    discardTimer: scopes.global({
      input: DiscardTimerInput,
      errors: [
        NoRunningTimerError.describe("There is no running timer to discard."),
      ],
      reduce(state) {
        if (!state.running) {
          throw new NoRunningTimerError("No timer is running");
        }
        state.running = null;
      },
    }),
    addEntry: scopes.global({
      input: AddEntryInput,
      errors: [DuplicateEntryIdError, InvalidTimeRangeError],
      reduce(state, input) {
        if (state.entries.some((e) => e.id === input.id)) {
          throw new DuplicateEntryIdError("Entry id already exists");
        }
        if (endsBefore(input.end, input.start)) {
          throw new InvalidTimeRangeError("End must be after start");
        }
        state.entries.push({
          id: input.id,
          description: input.description,
          projectId: input.projectId ?? null,
          start: input.start,
          end: input.end,
          billable: input.billable,
          tags: input.tags,
        });
      },
    }),
    addEntries: scopes.global({
      input: AddEntriesInput,
      errors: [DuplicateEntryIdError, InvalidTimeRangeError],
      reduce(state, { entries }) {
        const ids = new Set(state.entries.map((entry) => entry.id));
        if (state.running) ids.add(state.running.id);
        for (const entry of entries) {
          if (ids.has(entry.id))
            throw new DuplicateEntryIdError("Entry id already exists");
          if (endsBefore(entry.end, entry.start))
            throw new InvalidTimeRangeError("End must be after start");
          ids.add(entry.id);
        }
        for (const entry of entries)
          state.entries.push({ ...entry, projectId: entry.projectId ?? null });
      },
    }),
    deleteEntries: scopes.global({
      input: DeleteEntriesInput,
      reduce(state, input) {
        const ids = new Set(input.ids);
        state.entries = state.entries.filter((entry) => !ids.has(entry.id));
      },
    }),
    updateEntry: scopes.global({
      input: UpdateEntryInput,
      errors: [EntryNotFoundError, InvalidTimeRangeError],
      reduce(state, input) {
        const entry = state.entries.find((e) => e.id === input.id);
        if (!entry) {
          throw new EntryNotFoundError("Entry not found");
        }
        const nextStart = input.start ?? entry.start;
        const nextEnd = input.end ?? entry.end;
        if (endsBefore(nextEnd, nextStart)) {
          throw new InvalidTimeRangeError("End must be after start");
        }
        describe(entry, input);
        if (input.start) entry.start = input.start;
        if (input.end) entry.end = input.end;
      },
    }),
    deleteEntry: scopes.global({
      input: DeleteEntryInput,
      errors: [EntryNotFoundError],
      reduce(state, input) {
        const index = state.entries.findIndex((e) => e.id === input.id);
        if (index === -1) {
          throw new EntryNotFoundError("Entry not found");
        }
        state.entries.splice(index, 1);
      },
    }),
  }),
});

export const previous = materialize(
  defineDocumentModelFamily({
    versions: [timesheetModel.version({ modules: [timesheetTracking] })],
    upgradeManifest: timesheetUpgradeManifest,
  }),
).at(1);
