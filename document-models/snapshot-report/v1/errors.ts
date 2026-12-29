/**
 * The operation errors of version 1 of powerhouse/snapshot-report.
 * Each operation lists the errors it throws.
 */
import { ph } from "document-model";

export const DuplicateAccountError = ph.error("DuplicateAccountError", {
  code: "DUPLICATE_ACCOUNT",
  description: "An account with this ID already exists in the snapshot",
});

export const UpdateAccountTypeNotFoundError = ph.error(
  "UpdateAccountTypeNotFoundError",
  {
    code: "UPDATE_ACCOUNT_TYPE_ACCOUNT_NOT_FOUND",
    description: "The specified account was not found in the snapshot",
  },
);

export const RemoveAccountNotFoundError = ph.error(
  "RemoveAccountNotFoundError",
  {
    code: "REMOVE_ACCOUNT_NOT_FOUND",
    description: "The specified account was not found in the snapshot",
  },
);

export const SetStartingBalanceAccountNotFoundError = ph.error(
  "SetStartingBalanceAccountNotFoundError",
  {
    code: "SET_STARTING_BALANCE_ACCOUNT_NOT_FOUND",
    description: "The specified account was not found in the snapshot",
  },
);

export const SetEndingBalanceAccountNotFoundError = ph.error(
  "SetEndingBalanceAccountNotFoundError",
  {
    code: "SET_ENDING_BALANCE_ACCOUNT_NOT_FOUND",
    description: "The specified account was not found in the snapshot",
  },
);

export const RemoveStartingBalanceNotFoundError = ph.error(
  "RemoveStartingBalanceNotFoundError",
  {
    code: "REMOVE_STARTING_BALANCE_NOT_FOUND",
    description: "The specified balance was not found",
  },
);

export const RemoveEndingBalanceNotFoundError = ph.error(
  "RemoveEndingBalanceNotFoundError",
  {
    code: "REMOVE_ENDING_BALANCE_NOT_FOUND",
    description: "The specified balance was not found",
  },
);

export const DuplicateTransactionError = ph.error("DuplicateTransactionError", {
  code: "DUPLICATE_TRANSACTION",
  description: "A transaction with this ID already exists in the snapshot",
});

export const AddTransactionAccountNotFoundError = ph.error(
  "AddTransactionAccountNotFoundError",
  {
    code: "ADD_TRANSACTION_ACCOUNT_NOT_FOUND",
    description: "The specified account was not found in the snapshot",
  },
);

export const RemoveTransactionNotFoundError = ph.error(
  "RemoveTransactionNotFoundError",
  {
    code: "REMOVE_TRANSACTION_NOT_FOUND",
    description: "The specified transaction was not found",
  },
);

export const UpdateFlowTypeTransactionNotFoundError = ph.error(
  "UpdateFlowTypeTransactionNotFoundError",
  {
    code: "UPDATE_FLOW_TYPE_TRANSACTION_NOT_FOUND",
    description: "The specified transaction was not found",
  },
);
