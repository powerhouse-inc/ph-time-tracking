export type ErrorCode = "DUPLICATE_LEAD_ID" | "LEAD_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class DuplicateLeadIdError extends Error implements ReducerError {
  errorCode = "DUPLICATE_LEAD_ID" as ErrorCode;
  constructor(message = "DuplicateLeadIdError") {
    super(message);
  }
}

export class LeadNotFoundError extends Error implements ReducerError {
  errorCode = "LEAD_NOT_FOUND" as ErrorCode;
  constructor(message = "LeadNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddLead: { DuplicateLeadIdError },

  UpdateLead: { LeadNotFoundError },

  MoveLead: { LeadNotFoundError },

  ReorderLead: { LeadNotFoundError },

  DeleteLead: { LeadNotFoundError },
};
