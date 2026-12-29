export type ErrorCode = "LEAD_NOT_FOUND" | "DUPLICATE_TAG" | "TAG_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class LeadNotFoundError extends Error implements ReducerError {
  errorCode = "LEAD_NOT_FOUND" as ErrorCode;
  constructor(message = "LeadNotFoundError") {
    super(message);
  }
}

export class DuplicateTagError extends Error implements ReducerError {
  errorCode = "DUPLICATE_TAG" as ErrorCode;
  constructor(message = "DuplicateTagError") {
    super(message);
  }
}

export class TagNotFoundError extends Error implements ReducerError {
  errorCode = "TAG_NOT_FOUND" as ErrorCode;
  constructor(message = "TagNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddTag: { LeadNotFoundError, DuplicateTagError },

  RemoveTag: { LeadNotFoundError, TagNotFoundError },
};
