export type ErrorCode =
  | "LEAD_NOT_FOUND"
  | "DUPLICATE_ACTIVITY_ID"
  | "ACTIVITY_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class LeadNotFoundError extends Error implements ReducerError {
  errorCode = "LEAD_NOT_FOUND" as ErrorCode;
  constructor(message = "LeadNotFoundError") {
    super(message);
  }
}

export class DuplicateActivityIdError extends Error implements ReducerError {
  errorCode = "DUPLICATE_ACTIVITY_ID" as ErrorCode;
  constructor(message = "DuplicateActivityIdError") {
    super(message);
  }
}

export class ActivityNotFoundError extends Error implements ReducerError {
  errorCode = "ACTIVITY_NOT_FOUND" as ErrorCode;
  constructor(message = "ActivityNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddActivity: { LeadNotFoundError, DuplicateActivityIdError },

  DeleteActivity: { LeadNotFoundError, ActivityNotFoundError },
};
