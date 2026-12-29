/**
 * Version 1 of the AccountTransactions document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use AccountTransactionsV1 and
 * DocumentOf<typeof AccountTransactionsV1> from the model instead.
 */
import {
  PHDocumentController,
  createBaseState,
  defaultBaseState,
  type DocumentModelUtils,
  type GlobalStateOf,
  type LocalStateOf,
  type PHAuthState,
  type PHBaseState,
  type PHDocument,
  type PHDocumentState,
  type SignalDispatch,
} from "document-model";
import {
  AccountTransactionsV1,
  accountTransactionsUpgradeManifest,
} from "../family.js";
import * as customUtils from "./utils.js";

export const AccountTransactions = AccountTransactionsV1;

export const reducer = AccountTransactions.reducer;

export const actions = AccountTransactions.actions;

export const utils: DocumentModelUtils<AccountTransactionsPHState> = {
  ...AccountTransactions.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  AccountTransactions.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } =
  accountTransactionsUpgradeManifest;

export type AccountTransactionsGlobalState = GlobalStateOf<
  typeof AccountTransactions
>;

export type AccountTransactionsLocalState = LocalStateOf<
  typeof AccountTransactions
>;

export type AccountTransactionsPHState = PHBaseState & {
  global: AccountTransactionsGlobalState;
  local: AccountTransactionsLocalState;
};

export type AccountTransactionsDocument =
  PHDocument<AccountTransactionsPHState>;

export const {
  setAccount,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  updateTransactionPeriod,
  addBudget,
  updateBudget,
  deleteBudget,
} = AccountTransactions.actions;

export type SetAccountAction = ReturnType<typeof setAccount>;

export type AddTransactionAction = ReturnType<typeof addTransaction>;

export type UpdateTransactionAction = ReturnType<typeof updateTransaction>;

export type DeleteTransactionAction = ReturnType<typeof deleteTransaction>;

export type UpdateTransactionPeriodAction = ReturnType<
  typeof updateTransactionPeriod
>;

export type AddBudgetAction = ReturnType<typeof addBudget>;

export type UpdateBudgetAction = ReturnType<typeof updateBudget>;

export type DeleteBudgetAction = ReturnType<typeof deleteBudget>;

export type AccountTransactionsAccountAction = SetAccountAction;

export interface AccountTransactionsAccountOperations {
  setAccountOperation: (
    state: AccountTransactionsGlobalState,
    action: SetAccountAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const accountTransactionsAccountActions = { setAccount };

export type AccountTransactionsTransactionsAction =
  | AddTransactionAction
  | UpdateTransactionAction
  | DeleteTransactionAction
  | UpdateTransactionPeriodAction;

export interface AccountTransactionsTransactionsOperations {
  addTransactionOperation: (
    state: AccountTransactionsGlobalState,
    action: AddTransactionAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateTransactionOperation: (
    state: AccountTransactionsGlobalState,
    action: UpdateTransactionAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteTransactionOperation: (
    state: AccountTransactionsGlobalState,
    action: DeleteTransactionAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateTransactionPeriodOperation: (
    state: AccountTransactionsGlobalState,
    action: UpdateTransactionPeriodAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const accountTransactionsTransactionsActions = {
  addTransaction,
  updateTransaction,
  deleteTransaction,
  updateTransactionPeriod,
};

export type AccountTransactionsBudgetsAction =
  | AddBudgetAction
  | UpdateBudgetAction
  | DeleteBudgetAction;

export interface AccountTransactionsBudgetsOperations {
  addBudgetOperation: (
    state: AccountTransactionsGlobalState,
    action: AddBudgetAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateBudgetOperation: (
    state: AccountTransactionsGlobalState,
    action: UpdateBudgetAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteBudgetOperation: (
    state: AccountTransactionsGlobalState,
    action: DeleteBudgetAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const accountTransactionsBudgetsActions = {
  addBudget,
  updateBudget,
  deleteBudget,
};

export type AccountTransactionsAction =
  | AccountTransactionsAccountAction
  | AccountTransactionsTransactionsAction
  | AccountTransactionsBudgetsAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<AccountTransactionsPHState> =
  AccountTransactions.utils;

export function isAccountTransactionsDocument(
  document: unknown,
): document is AccountTransactionsDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsAccountTransactionsDocument(
  document: unknown,
): asserts document is AccountTransactionsDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isAccountTransactionsState(
  state: unknown,
): state is AccountTransactionsPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsAccountTransactionsState(
  state: unknown,
): asserts state is AccountTransactionsPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: AccountTransactionsGlobalState =
  AccountTransactions.utils.createState().global;

export const initialLocalState: AccountTransactionsLocalState =
  AccountTransactions.utils.createState().local;

export function defaultGlobalState(): AccountTransactionsGlobalState {
  return AccountTransactions.utils.createState().global;
}

export function defaultLocalState(): AccountTransactionsLocalState {
  return AccountTransactions.utils.createState().local;
}

export function defaultPHState(): AccountTransactionsPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<AccountTransactionsGlobalState>,
): AccountTransactionsGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<AccountTransactionsLocalState>,
): AccountTransactionsLocalState {
  return {
    ...defaultLocalState(),
    ...(state || {}),
  } as AccountTransactionsLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<AccountTransactionsGlobalState>,
  localState?: Partial<AccountTransactionsLocalState>,
): AccountTransactionsPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createAccountTransactionsDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<AccountTransactionsGlobalState>;
    local?: Partial<AccountTransactionsLocalState>;
  }>,
): AccountTransactionsDocument {
  return AccountTransactions.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const AccountTransactionsController =
  PHDocumentController.forDocumentModel<
    AccountTransactionsPHState,
    AccountTransactionsAction
  >(AccountTransactions);
