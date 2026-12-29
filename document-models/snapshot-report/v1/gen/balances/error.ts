export type ErrorCode =
  | "SET_STARTING_BALANCE_ACCOUNT_NOT_FOUND"
  | "SET_ENDING_BALANCE_ACCOUNT_NOT_FOUND"
  | "REMOVE_STARTING_BALANCE_NOT_FOUND"
  | "REMOVE_ENDING_BALANCE_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class SetStartingBalanceAccountNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "SET_STARTING_BALANCE_ACCOUNT_NOT_FOUND" as ErrorCode;
  constructor(message = "SetStartingBalanceAccountNotFoundError") {
    super(message);
  }
}

export class SetEndingBalanceAccountNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "SET_ENDING_BALANCE_ACCOUNT_NOT_FOUND" as ErrorCode;
  constructor(message = "SetEndingBalanceAccountNotFoundError") {
    super(message);
  }
}

export class RemoveStartingBalanceNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "REMOVE_STARTING_BALANCE_NOT_FOUND" as ErrorCode;
  constructor(message = "RemoveStartingBalanceNotFoundError") {
    super(message);
  }
}

export class RemoveEndingBalanceNotFoundError
  extends Error
  implements ReducerError
{
  errorCode = "REMOVE_ENDING_BALANCE_NOT_FOUND" as ErrorCode;
  constructor(message = "RemoveEndingBalanceNotFoundError") {
    super(message);
  }
}

export const errors = {
  SetStartingBalance: { SetStartingBalanceAccountNotFoundError },

  SetEndingBalance: { SetEndingBalanceAccountNotFoundError },

  RemoveStartingBalance: { RemoveStartingBalanceNotFoundError },

  RemoveEndingBalance: { RemoveEndingBalanceNotFoundError },
};
