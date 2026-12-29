export type ErrorCode =
  | "EMPTY_OWNER"
  | "INVALID_STAGE_TRANSITION"
  | "OWNER_REQUIRED"
  | "ITEM_NOT_ACTIVE"
  | "DISPOSITION_REASON_REQUIRED"
  | "CANNOT_RESUME_KILLED";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class EmptyOwnerError extends Error implements ReducerError {
  errorCode = "EMPTY_OWNER" as ErrorCode;
  constructor(message = "EmptyOwnerError") {
    super(message);
  }
}

export class InvalidStageTransitionError extends Error implements ReducerError {
  errorCode = "INVALID_STAGE_TRANSITION" as ErrorCode;
  constructor(message = "InvalidStageTransitionError") {
    super(message);
  }
}

export class OwnerRequiredError extends Error implements ReducerError {
  errorCode = "OWNER_REQUIRED" as ErrorCode;
  constructor(message = "OwnerRequiredError") {
    super(message);
  }
}

export class ItemNotActiveError extends Error implements ReducerError {
  errorCode = "ITEM_NOT_ACTIVE" as ErrorCode;
  constructor(message = "ItemNotActiveError") {
    super(message);
  }
}

export class DispositionReasonRequiredError
  extends Error
  implements ReducerError
{
  errorCode = "DISPOSITION_REASON_REQUIRED" as ErrorCode;
  constructor(message = "DispositionReasonRequiredError") {
    super(message);
  }
}

export class CannotResumeKilledError extends Error implements ReducerError {
  errorCode = "CANNOT_RESUME_KILLED" as ErrorCode;
  constructor(message = "CannotResumeKilledError") {
    super(message);
  }
}

export const errors = {
  AssignOwner: { EmptyOwnerError },

  AdvanceStage: {
    InvalidStageTransitionError,
    OwnerRequiredError,
    ItemNotActiveError,
  },

  Publish: { InvalidStageTransitionError, ItemNotActiveError },

  Park: { DispositionReasonRequiredError, ItemNotActiveError },

  Kill: { DispositionReasonRequiredError, ItemNotActiveError },

  Resume: { CannotResumeKilledError },
};
