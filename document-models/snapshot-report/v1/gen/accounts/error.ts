export type ErrorCode =
  | "DUPLICATE_ACCOUNT"
  | "UPDATE_ACCOUNT_TYPE_ACCOUNT_NOT_FOUND"
  | "REMOVE_ACCOUNT_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class DuplicateAccountError extends Error implements ReducerError {
  errorCode = "DUPLICATE_ACCOUNT" as ErrorCode;
  constructor(message = "DuplicateAccountError") {
    super(message);
  }
}

export class UpdateAccountTypeNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "UPDATE_ACCOUNT_TYPE_ACCOUNT_NOT_FOUND" as ErrorCode;
  constructor(message = "UpdateAccountTypeNotFoundError") {
    super(message);
  }
}

export class RemoveAccountNotFoundError extends Error implements ReducerError {
  errorCode = "REMOVE_ACCOUNT_NOT_FOUND" as ErrorCode;
  constructor(message = "RemoveAccountNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddSnapshotAccount: { DuplicateAccountError },

  UpdateSnapshotAccountType: { UpdateAccountTypeNotFoundError },

  RemoveSnapshotAccount: { RemoveAccountNotFoundError },
};
