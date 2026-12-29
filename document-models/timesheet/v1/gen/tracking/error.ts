export type ErrorCode =
  | "TIMER_ALREADY_RUNNING"
  | "NO_RUNNING_TIMER"
  | "INVALID_TIME_RANGE"
  | "DUPLICATE_ENTRY_ID"
  | "ENTRY_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class TimerAlreadyRunningError extends Error implements ReducerError {
  errorCode = "TIMER_ALREADY_RUNNING" as ErrorCode;
  constructor(message = "TimerAlreadyRunningError") {
    super(message);
  }
}

export class NoRunningTimerError extends Error implements ReducerError {
  errorCode = "NO_RUNNING_TIMER" as ErrorCode;
  constructor(message = "NoRunningTimerError") {
    super(message);
  }
}

export class InvalidTimeRangeError extends Error implements ReducerError {
  errorCode = "INVALID_TIME_RANGE" as ErrorCode;
  constructor(message = "InvalidTimeRangeError") {
    super(message);
  }
}

export class DuplicateEntryIdError extends Error implements ReducerError {
  errorCode = "DUPLICATE_ENTRY_ID" as ErrorCode;
  constructor(message = "DuplicateEntryIdError") {
    super(message);
  }
}

export class EntryNotFoundError extends Error implements ReducerError {
  errorCode = "ENTRY_NOT_FOUND" as ErrorCode;
  constructor(message = "EntryNotFoundError") {
    super(message);
  }
}

export const errors = {
  StartTimer: { TimerAlreadyRunningError },

  StopTimer: { NoRunningTimerError, InvalidTimeRangeError },

  DiscardTimer: { NoRunningTimerError },

  AddEntry: { DuplicateEntryIdError, InvalidTimeRangeError },

  UpdateEntry: { EntryNotFoundError, InvalidTimeRangeError },

  DeleteEntry: { EntryNotFoundError },
};
