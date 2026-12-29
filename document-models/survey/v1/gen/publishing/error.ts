export type ErrorCode = "CANNOT_PUBLISH_TEMPLATE";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class CannotPublishTemplateError extends Error implements ReducerError {
  errorCode = "CANNOT_PUBLISH_TEMPLATE" as ErrorCode;
  constructor(message = "CannotPublishTemplateError") {
    super(message);
  }
}

export const errors = {
  PublishSurvey: { CannotPublishTemplateError },
};
