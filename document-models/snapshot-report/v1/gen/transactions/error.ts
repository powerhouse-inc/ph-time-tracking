export type ErrorCode =
  | "DUPLICATE_TRANSACTION"
  | "ADD_TRANSACTION_ACCOUNT_NOT_FOUND"
  | "REMOVE_TRANSACTION_NOT_FOUND"
  | "UPDATE_FLOW_TYPE_TRANSACTION_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class DuplicateTransactionError extends Error implements ReducerError {
  errorCode = "DUPLICATE_TRANSACTION" as ErrorCode;
  constructor(message = "DuplicateTransactionError") {
    super(message);
  }
}

export class AddTransactionAccountNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "ADD_TRANSACTION_ACCOUNT_NOT_FOUND" as ErrorCode;
  constructor(message = "AddTransactionAccountNotFoundError") {
    super(message);
  }
}

export class RemoveTransactionNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "REMOVE_TRANSACTION_NOT_FOUND" as ErrorCode;
  constructor(message = "RemoveTransactionNotFoundError") {
    super(message);
  }
}

export class UpdateFlowTypeTransactionNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "UPDATE_FLOW_TYPE_TRANSACTION_NOT_FOUND" as ErrorCode;
  constructor(message = "UpdateFlowTypeTransactionNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddTransaction: {
    DuplicateTransactionError,
    AddTransactionAccountNotFoundError,
  },

  RemoveTransaction: { RemoveTransactionNotFoundError },

  UpdateTransactionFlowType: { UpdateFlowTypeTransactionNotFoundError },
};
