/**
 * The operation errors of version 1 of powerhouse/timesheet.
 * Each operation lists the errors it throws.
 */
import { ph } from "document-model";

export const TimerAlreadyRunningError = ph.error("TimerAlreadyRunningError", {
  code: "TIMER_ALREADY_RUNNING",
  description: "A timer is already running for this timesheet.",
});

export const NoRunningTimerError = ph.error("NoRunningTimerError", {
  code: "NO_RUNNING_TIMER",
});

export const InvalidTimeRangeError = ph.error("InvalidTimeRangeError", {
  code: "INVALID_TIME_RANGE",
  description: "The end time must not be before the start time.",
});

export const DuplicateEntryIdError = ph.error("DuplicateEntryIdError", {
  code: "DUPLICATE_ENTRY_ID",
  description: "An entry with this id already exists.",
});

export const EntryNotFoundError = ph.error("EntryNotFoundError", {
  code: "ENTRY_NOT_FOUND",
  description: "No entry with this id exists.",
});
