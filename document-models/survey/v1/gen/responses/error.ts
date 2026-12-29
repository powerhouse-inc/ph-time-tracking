export type ErrorCode =
  | "SURVEY_NOT_OPEN"
  | "UNKNOWN_QUESTION"
  | "RESPONSE_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class SurveyNotOpenError extends Error implements ReducerError {
  errorCode = "SURVEY_NOT_OPEN" as ErrorCode;
  constructor(message = "SurveyNotOpenError") {
    super(message);
  }
}

export class UnknownQuestionError extends Error implements ReducerError {
  errorCode = "UNKNOWN_QUESTION" as ErrorCode;
  constructor(message = "UnknownQuestionError") {
    super(message);
  }
}

export class ResponseNotFoundError extends Error implements ReducerError {
  errorCode = "RESPONSE_NOT_FOUND" as ErrorCode;
  constructor(message = "ResponseNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddResponse: { SurveyNotOpenError, UnknownQuestionError },

  DeleteResponse: { ResponseNotFoundError },
};
