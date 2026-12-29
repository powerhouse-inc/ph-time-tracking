/**
 * Version 1 of the Accounts document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use AccountsV1 and
 * DocumentOf<typeof AccountsV1> from the model instead.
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
import { AccountsV1, accountsUpgradeManifest } from "../family.js";
import * as customUtils from "./utils.js";

export const Accounts = AccountsV1;

export const reducer = Accounts.reducer;

export const actions = Accounts.actions;

export const utils: DocumentModelUtils<AccountsPHState> = {
  ...Accounts.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  Accounts.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } = accountsUpgradeManifest;

export type AccountsGlobalState = GlobalStateOf<typeof Accounts>;

export type AccountsLocalState = LocalStateOf<typeof Accounts>;

export type AccountsPHState = PHBaseState & {
  global: AccountsGlobalState;
  local: AccountsLocalState;
};

export type AccountsDocument = PHDocument<AccountsPHState>;

export const { addAccount, updateAccount, deleteAccount, updateKycStatus } =
  Accounts.actions;

export type AddAccountAction = ReturnType<typeof addAccount>;

export type UpdateAccountAction = ReturnType<typeof updateAccount>;

export type DeleteAccountAction = ReturnType<typeof deleteAccount>;

export type UpdateKycStatusAction = ReturnType<typeof updateKycStatus>;

export type AccountsAccountsAction =
  | AddAccountAction
  | UpdateAccountAction
  | DeleteAccountAction
  | UpdateKycStatusAction;

export interface AccountsAccountsOperations {
  addAccountOperation: (
    state: AccountsGlobalState,
    action: AddAccountAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateAccountOperation: (
    state: AccountsGlobalState,
    action: UpdateAccountAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteAccountOperation: (
    state: AccountsGlobalState,
    action: DeleteAccountAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateKycStatusOperation: (
    state: AccountsGlobalState,
    action: UpdateKycStatusAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const accountsAccountsActions = {
  addAccount,
  updateAccount,
  deleteAccount,
  updateKycStatus,
};

export type AccountsAction = AccountsAccountsAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<AccountsPHState> = Accounts.utils;

export function isAccountsDocument(
  document: unknown,
): document is AccountsDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsAccountsDocument(
  document: unknown,
): asserts document is AccountsDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isAccountsState(state: unknown): state is AccountsPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsAccountsState(
  state: unknown,
): asserts state is AccountsPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: AccountsGlobalState =
  Accounts.utils.createState().global;

export const initialLocalState: AccountsLocalState =
  Accounts.utils.createState().local;

export function defaultGlobalState(): AccountsGlobalState {
  return Accounts.utils.createState().global;
}

export function defaultLocalState(): AccountsLocalState {
  return Accounts.utils.createState().local;
}

export function defaultPHState(): AccountsPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<AccountsGlobalState>,
): AccountsGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<AccountsLocalState>,
): AccountsLocalState {
  return { ...defaultLocalState(), ...(state || {}) } as AccountsLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<AccountsGlobalState>,
  localState?: Partial<AccountsLocalState>,
): AccountsPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createAccountsDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<AccountsGlobalState>;
    local?: Partial<AccountsLocalState>;
  }>,
): AccountsDocument {
  return Accounts.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const AccountsController = PHDocumentController.forDocumentModel<
  AccountsPHState,
  AccountsAction
>(Accounts);
