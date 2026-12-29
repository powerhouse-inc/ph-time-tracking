export type ErrorCode = "SECTION_NOT_FOUND" | "QUESTION_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class SectionNotFoundError extends Error implements ReducerError {
  errorCode = "SECTION_NOT_FOUND" as ErrorCode;
  constructor(message = "SectionNotFoundError") {
    super(message);
  }
}

export class QuestionNotFoundError extends Error implements ReducerError {
  errorCode = "QUESTION_NOT_FOUND" as ErrorCode;
  constructor(message = "QuestionNotFoundError") {
    super(message);
  }
}

export const errors = {
  UpdateSection: { SectionNotFoundError },

  UpdateQuestion: { QuestionNotFoundError },
};
