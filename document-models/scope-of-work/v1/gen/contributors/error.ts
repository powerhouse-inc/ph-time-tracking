export type ErrorCode = "AGENT_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class AgentNotFoundError extends Error implements ReducerError {
  errorCode = "AGENT_NOT_FOUND" as ErrorCode;
  constructor(message = "AgentNotFoundError") {
    super(message);
  }
}

export const errors = {
  RemoveAgent: { AgentNotFoundError },
};
