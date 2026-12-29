/**
 * The Timesheet tracking operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddEntryInput,
  DeleteEntryInput,
  DiscardTimerInput,
  SetOwnerInput,
  StartTimerInput,
  StopTimerInput,
  timesheetModel,
  UpdateEntryInput,
} from "../definition.js";
import {
  DuplicateEntryIdError,
  EntryNotFoundError,
  InvalidTimeRangeError,
  NoRunningTimerError,
  TimerAlreadyRunningError,
} from "../errors.js";

export const timesheetTracking = timesheetModel.module("tracking", {
  description: "Time entry tracking and the live timer.",
  operations: (scopes) => ({
    setOwner: scopes.global({
      input: SetOwnerInput,
      reduce(state, _input, { action }) {
        state.ownerAddress = action.input.ownerAddress;
      },
    }),
    startTimer: scopes.global({
      input: StartTimerInput,
      errors: [TimerAlreadyRunningError],
      reduce(state, _input, { action }) {
        if (state.running) {
          throw new TimerAlreadyRunningError("A timer is already running");
        }
        state.running = {
          id: action.input.id,
          description: action.input.description,
          projectId: action.input.projectId ?? null,
          start: action.input.start,
          billable: action.input.billable,
          tags: action.input.tags,
        };
      },
    }),
    stopTimer: scopes.global({
      input: StopTimerInput,
      errors: [
        NoRunningTimerError.describe("There is no running timer to stop."),
        InvalidTimeRangeError,
      ],
      reduce(state, _input, { action }) {
        if (!state.running) {
          throw new NoRunningTimerError("No timer is running");
        }
        if (
          new Date(action.input.end).getTime() <
          new Date(state.running.start).getTime()
        ) {
          throw new InvalidTimeRangeError("End must be after start");
        }
        state.entries.push({
          id: state.running.id,
          description: state.running.description,
          projectId: state.running.projectId ?? null,
          start: state.running.start,
          end: action.input.end,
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
      reduce(state, _input) {
        if (!state.running) {
          throw new NoRunningTimerError("No timer is running");
        }
        state.running = null;
      },
    }),
    addEntry: scopes.global({
      input: AddEntryInput,
      errors: [DuplicateEntryIdError, InvalidTimeRangeError],
      reduce(state, _input, { action }) {
        if (state.entries.some((e) => e.id === action.input.id)) {
          throw new DuplicateEntryIdError("Entry id already exists");
        }
        if (
          new Date(action.input.end).getTime() <
          new Date(action.input.start).getTime()
        ) {
          throw new InvalidTimeRangeError("End must be after start");
        }
        state.entries.push({
          id: action.input.id,
          description: action.input.description,
          projectId: action.input.projectId ?? null,
          start: action.input.start,
          end: action.input.end,
          billable: action.input.billable,
          tags: action.input.tags,
        });
      },
    }),
    updateEntry: scopes.global({
      input: UpdateEntryInput,
      errors: [EntryNotFoundError, InvalidTimeRangeError],
      reduce(state, _input, { action }) {
        const entry = state.entries.find((e) => e.id === action.input.id);
        if (!entry) {
          throw new EntryNotFoundError("Entry not found");
        }
        const nextStart = action.input.start ?? entry.start;
        const nextEnd = action.input.end ?? entry.end;
        if (new Date(nextEnd).getTime() < new Date(nextStart).getTime()) {
          throw new InvalidTimeRangeError("End must be after start");
        }
        if (action.input.description)
          entry.description = action.input.description;
        // A project given as null is taken off the entry; one left out stays.
        if (action.input.projectId !== undefined)
          entry.projectId = action.input.projectId || null;
        if (action.input.start) entry.start = action.input.start;
        if (action.input.end) entry.end = action.input.end;
        if (
          action.input.billable !== undefined &&
          action.input.billable !== null
        )
          entry.billable = action.input.billable;
        if (action.input.tags) entry.tags = action.input.tags;
      },
    }),
    deleteEntry: scopes.global({
      input: DeleteEntryInput,
      errors: [EntryNotFoundError],
      reduce(state, _input, { action }) {
        const index = state.entries.findIndex((e) => e.id === action.input.id);
        if (index === -1) {
          throw new EntryNotFoundError("Entry not found");
        }
        state.entries.splice(index, 1);
      },
    }),
  }),
});
