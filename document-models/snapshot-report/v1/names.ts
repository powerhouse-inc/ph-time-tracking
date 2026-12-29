/**
 * Version 1 of the Snapshot Report document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use SnapshotReportV1 and
 * DocumentOf<typeof SnapshotReportV1> from the model instead.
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
import { SnapshotReportV1, snapshotReportUpgradeManifest } from "../family.js";
import * as customUtils from "./utils.js";

export const SnapshotReport = SnapshotReportV1;

export const reducer = SnapshotReport.reducer;

export const actions = SnapshotReport.actions;

export const utils: DocumentModelUtils<SnapshotReportPHState> = {
  ...SnapshotReport.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  SnapshotReport.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } =
  snapshotReportUpgradeManifest;

export type SnapshotReportGlobalState = GlobalStateOf<typeof SnapshotReport>;

export type SnapshotReportLocalState = LocalStateOf<typeof SnapshotReport>;

export type SnapshotReportPHState = PHBaseState & {
  global: SnapshotReportGlobalState;
  local: SnapshotReportLocalState;
};

export type SnapshotReportDocument = PHDocument<SnapshotReportPHState>;

export const {
  setReportConfig,
  setAccountsDocument,
  setPeriod,
  addOwnerId,
  setPeriodStart,
  setPeriodEnd,
  removeOwnerId,
  addSnapshotAccount,
  updateSnapshotAccountType,
  removeSnapshotAccount,
  setStartingBalance,
  setEndingBalance,
  removeStartingBalance,
  removeEndingBalance,
  addTransaction,
  removeTransaction,
  updateTransactionFlowType,
  recalculateFlowTypes,
} = SnapshotReport.actions;

export type SetReportConfigAction = ReturnType<typeof setReportConfig>;

export type SetAccountsDocumentAction = ReturnType<typeof setAccountsDocument>;

export type SetPeriodAction = ReturnType<typeof setPeriod>;

export type AddOwnerIdAction = ReturnType<typeof addOwnerId>;

export type SetPeriodStartAction = ReturnType<typeof setPeriodStart>;

export type SetPeriodEndAction = ReturnType<typeof setPeriodEnd>;

export type RemoveOwnerIdAction = ReturnType<typeof removeOwnerId>;

export type AddSnapshotAccountAction = ReturnType<typeof addSnapshotAccount>;

export type UpdateSnapshotAccountTypeAction = ReturnType<
  typeof updateSnapshotAccountType
>;

export type RemoveSnapshotAccountAction = ReturnType<
  typeof removeSnapshotAccount
>;

export type SetStartingBalanceAction = ReturnType<typeof setStartingBalance>;

export type SetEndingBalanceAction = ReturnType<typeof setEndingBalance>;

export type RemoveStartingBalanceAction = ReturnType<
  typeof removeStartingBalance
>;

export type RemoveEndingBalanceAction = ReturnType<typeof removeEndingBalance>;

export type AddTransactionAction = ReturnType<typeof addTransaction>;

export type RemoveTransactionAction = ReturnType<typeof removeTransaction>;

export type UpdateTransactionFlowTypeAction = ReturnType<
  typeof updateTransactionFlowType
>;

export type RecalculateFlowTypesAction = ReturnType<
  typeof recalculateFlowTypes
>;

export type SnapshotReportConfigurationAction =
  | SetReportConfigAction
  | SetAccountsDocumentAction
  | SetPeriodAction
  | AddOwnerIdAction
  | SetPeriodStartAction
  | SetPeriodEndAction
  | RemoveOwnerIdAction;

export interface SnapshotReportConfigurationOperations {
  setReportConfigOperation: (
    state: SnapshotReportGlobalState,
    action: SetReportConfigAction,
    dispatch?: SignalDispatch,
  ) => void;
  setAccountsDocumentOperation: (
    state: SnapshotReportGlobalState,
    action: SetAccountsDocumentAction,
    dispatch?: SignalDispatch,
  ) => void;
  setPeriodOperation: (
    state: SnapshotReportGlobalState,
    action: SetPeriodAction,
    dispatch?: SignalDispatch,
  ) => void;
  addOwnerIdOperation: (
    state: SnapshotReportGlobalState,
    action: AddOwnerIdAction,
    dispatch?: SignalDispatch,
  ) => void;
  setPeriodStartOperation: (
    state: SnapshotReportGlobalState,
    action: SetPeriodStartAction,
    dispatch?: SignalDispatch,
  ) => void;
  setPeriodEndOperation: (
    state: SnapshotReportGlobalState,
    action: SetPeriodEndAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeOwnerIdOperation: (
    state: SnapshotReportGlobalState,
    action: RemoveOwnerIdAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const snapshotReportConfigurationActions = {
  setReportConfig,
  setAccountsDocument,
  setPeriod,
  addOwnerId,
  setPeriodStart,
  setPeriodEnd,
  removeOwnerId,
};

export type SnapshotReportAccountsAction =
  | AddSnapshotAccountAction
  | UpdateSnapshotAccountTypeAction
  | RemoveSnapshotAccountAction;

export interface SnapshotReportAccountsOperations {
  addSnapshotAccountOperation: (
    state: SnapshotReportGlobalState,
    action: AddSnapshotAccountAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateSnapshotAccountTypeOperation: (
    state: SnapshotReportGlobalState,
    action: UpdateSnapshotAccountTypeAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeSnapshotAccountOperation: (
    state: SnapshotReportGlobalState,
    action: RemoveSnapshotAccountAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const snapshotReportAccountsActions = {
  addSnapshotAccount,
  updateSnapshotAccountType,
  removeSnapshotAccount,
};

export type SnapshotReportBalancesAction =
  | SetStartingBalanceAction
  | SetEndingBalanceAction
  | RemoveStartingBalanceAction
  | RemoveEndingBalanceAction;

export interface SnapshotReportBalancesOperations {
  setStartingBalanceOperation: (
    state: SnapshotReportGlobalState,
    action: SetStartingBalanceAction,
    dispatch?: SignalDispatch,
  ) => void;
  setEndingBalanceOperation: (
    state: SnapshotReportGlobalState,
    action: SetEndingBalanceAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeStartingBalanceOperation: (
    state: SnapshotReportGlobalState,
    action: RemoveStartingBalanceAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeEndingBalanceOperation: (
    state: SnapshotReportGlobalState,
    action: RemoveEndingBalanceAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const snapshotReportBalancesActions = {
  setStartingBalance,
  setEndingBalance,
  removeStartingBalance,
  removeEndingBalance,
};

export type SnapshotReportTransactionsAction =
  | AddTransactionAction
  | RemoveTransactionAction
  | UpdateTransactionFlowTypeAction
  | RecalculateFlowTypesAction;

export interface SnapshotReportTransactionsOperations {
  addTransactionOperation: (
    state: SnapshotReportGlobalState,
    action: AddTransactionAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeTransactionOperation: (
    state: SnapshotReportGlobalState,
    action: RemoveTransactionAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateTransactionFlowTypeOperation: (
    state: SnapshotReportGlobalState,
    action: UpdateTransactionFlowTypeAction,
    dispatch?: SignalDispatch,
  ) => void;
  recalculateFlowTypesOperation: (
    state: SnapshotReportGlobalState,
    action: RecalculateFlowTypesAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const snapshotReportTransactionsActions = {
  addTransaction,
  removeTransaction,
  updateTransactionFlowType,
  recalculateFlowTypes,
};

export type SnapshotReportAction =
  | SnapshotReportConfigurationAction
  | SnapshotReportAccountsAction
  | SnapshotReportBalancesAction
  | SnapshotReportTransactionsAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<SnapshotReportPHState> =
  SnapshotReport.utils;

export function isSnapshotReportDocument(
  document: unknown,
): document is SnapshotReportDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsSnapshotReportDocument(
  document: unknown,
): asserts document is SnapshotReportDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isSnapshotReportState(
  state: unknown,
): state is SnapshotReportPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsSnapshotReportState(
  state: unknown,
): asserts state is SnapshotReportPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: SnapshotReportGlobalState =
  SnapshotReport.utils.createState().global;

export const initialLocalState: SnapshotReportLocalState =
  SnapshotReport.utils.createState().local;

export function defaultGlobalState(): SnapshotReportGlobalState {
  return SnapshotReport.utils.createState().global;
}

export function defaultLocalState(): SnapshotReportLocalState {
  return SnapshotReport.utils.createState().local;
}

export function defaultPHState(): SnapshotReportPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<SnapshotReportGlobalState>,
): SnapshotReportGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<SnapshotReportLocalState>,
): SnapshotReportLocalState {
  return {
    ...defaultLocalState(),
    ...(state || {}),
  } as SnapshotReportLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<SnapshotReportGlobalState>,
  localState?: Partial<SnapshotReportLocalState>,
): SnapshotReportPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createSnapshotReportDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<SnapshotReportGlobalState>;
    local?: Partial<SnapshotReportLocalState>;
  }>,
): SnapshotReportDocument {
  return SnapshotReport.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const SnapshotReportController = PHDocumentController.forDocumentModel<
  SnapshotReportPHState,
  SnapshotReportAction
>(SnapshotReport);
