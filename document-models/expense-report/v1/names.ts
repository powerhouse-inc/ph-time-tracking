/**
 * Version 1 of the ExpenseReport document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use ExpenseReportV1 and
 * DocumentOf<typeof ExpenseReportV1> from the model instead.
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
import { ExpenseReportV1, expenseReportUpgradeManifest } from "../family.js";
import * as customUtils from "./utils.js";

export const ExpenseReport = ExpenseReportV1;

export const reducer = ExpenseReport.reducer;

export const actions = ExpenseReport.actions;

export const utils: DocumentModelUtils<ExpenseReportPHState> = {
  ...ExpenseReport.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  ExpenseReport.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } =
  expenseReportUpgradeManifest;

export type ExpenseReportGlobalState = GlobalStateOf<typeof ExpenseReport>;

export type ExpenseReportLocalState = LocalStateOf<typeof ExpenseReport>;

export type ExpenseReportPHState = PHBaseState & {
  global: ExpenseReportGlobalState;
  local: ExpenseReportLocalState;
};

export type ExpenseReportDocument = PHDocument<ExpenseReportPHState>;

export const {
  addWallet,
  removeWallet,
  addBillingStatement,
  removeBillingStatement,
  addLineItem,
  updateLineItem,
  removeLineItem,
  addLineItemGroup,
  updateLineItemGroup,
  removeLineItemGroup,
  setGroupTotals,
  removeGroupTotals,
  setPeriodStart,
  setPeriodEnd,
  updateWallet,
  setOwnerId,
  setStatus,
  setPeriod,
} = ExpenseReport.actions;

export type AddWalletAction = ReturnType<typeof addWallet>;

export type RemoveWalletAction = ReturnType<typeof removeWallet>;

export type AddBillingStatementAction = ReturnType<typeof addBillingStatement>;

export type RemoveBillingStatementAction = ReturnType<
  typeof removeBillingStatement
>;

export type AddLineItemAction = ReturnType<typeof addLineItem>;

export type UpdateLineItemAction = ReturnType<typeof updateLineItem>;

export type RemoveLineItemAction = ReturnType<typeof removeLineItem>;

export type AddLineItemGroupAction = ReturnType<typeof addLineItemGroup>;

export type UpdateLineItemGroupAction = ReturnType<typeof updateLineItemGroup>;

export type RemoveLineItemGroupAction = ReturnType<typeof removeLineItemGroup>;

export type SetGroupTotalsAction = ReturnType<typeof setGroupTotals>;

export type RemoveGroupTotalsAction = ReturnType<typeof removeGroupTotals>;

export type SetPeriodStartAction = ReturnType<typeof setPeriodStart>;

export type SetPeriodEndAction = ReturnType<typeof setPeriodEnd>;

export type UpdateWalletAction = ReturnType<typeof updateWallet>;

export type SetOwnerIdAction = ReturnType<typeof setOwnerId>;

export type SetStatusAction = ReturnType<typeof setStatus>;

export type SetPeriodAction = ReturnType<typeof setPeriod>;

export type ExpenseReportWalletAction =
  | AddWalletAction
  | RemoveWalletAction
  | AddBillingStatementAction
  | RemoveBillingStatementAction
  | AddLineItemAction
  | UpdateLineItemAction
  | RemoveLineItemAction
  | AddLineItemGroupAction
  | UpdateLineItemGroupAction
  | RemoveLineItemGroupAction
  | SetGroupTotalsAction
  | RemoveGroupTotalsAction
  | SetPeriodStartAction
  | SetPeriodEndAction
  | UpdateWalletAction
  | SetOwnerIdAction
  | SetStatusAction
  | SetPeriodAction;

export interface ExpenseReportWalletOperations {
  addWalletOperation: (
    state: ExpenseReportGlobalState,
    action: AddWalletAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeWalletOperation: (
    state: ExpenseReportGlobalState,
    action: RemoveWalletAction,
    dispatch?: SignalDispatch,
  ) => void;
  addBillingStatementOperation: (
    state: ExpenseReportGlobalState,
    action: AddBillingStatementAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeBillingStatementOperation: (
    state: ExpenseReportGlobalState,
    action: RemoveBillingStatementAction,
    dispatch?: SignalDispatch,
  ) => void;
  addLineItemOperation: (
    state: ExpenseReportGlobalState,
    action: AddLineItemAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateLineItemOperation: (
    state: ExpenseReportGlobalState,
    action: UpdateLineItemAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeLineItemOperation: (
    state: ExpenseReportGlobalState,
    action: RemoveLineItemAction,
    dispatch?: SignalDispatch,
  ) => void;
  addLineItemGroupOperation: (
    state: ExpenseReportGlobalState,
    action: AddLineItemGroupAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateLineItemGroupOperation: (
    state: ExpenseReportGlobalState,
    action: UpdateLineItemGroupAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeLineItemGroupOperation: (
    state: ExpenseReportGlobalState,
    action: RemoveLineItemGroupAction,
    dispatch?: SignalDispatch,
  ) => void;
  setGroupTotalsOperation: (
    state: ExpenseReportGlobalState,
    action: SetGroupTotalsAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeGroupTotalsOperation: (
    state: ExpenseReportGlobalState,
    action: RemoveGroupTotalsAction,
    dispatch?: SignalDispatch,
  ) => void;
  setPeriodStartOperation: (
    state: ExpenseReportGlobalState,
    action: SetPeriodStartAction,
    dispatch?: SignalDispatch,
  ) => void;
  setPeriodEndOperation: (
    state: ExpenseReportGlobalState,
    action: SetPeriodEndAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateWalletOperation: (
    state: ExpenseReportGlobalState,
    action: UpdateWalletAction,
    dispatch?: SignalDispatch,
  ) => void;
  setOwnerIdOperation: (
    state: ExpenseReportGlobalState,
    action: SetOwnerIdAction,
    dispatch?: SignalDispatch,
  ) => void;
  setStatusOperation: (
    state: ExpenseReportGlobalState,
    action: SetStatusAction,
    dispatch?: SignalDispatch,
  ) => void;
  setPeriodOperation: (
    state: ExpenseReportGlobalState,
    action: SetPeriodAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const expenseReportWalletActions = {
  addWallet,
  removeWallet,
  addBillingStatement,
  removeBillingStatement,
  addLineItem,
  updateLineItem,
  removeLineItem,
  addLineItemGroup,
  updateLineItemGroup,
  removeLineItemGroup,
  setGroupTotals,
  removeGroupTotals,
  setPeriodStart,
  setPeriodEnd,
  updateWallet,
  setOwnerId,
  setStatus,
  setPeriod,
};

export type ExpenseReportAction = ExpenseReportWalletAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<ExpenseReportPHState> =
  ExpenseReport.utils;

export function isExpenseReportDocument(
  document: unknown,
): document is ExpenseReportDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsExpenseReportDocument(
  document: unknown,
): asserts document is ExpenseReportDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isExpenseReportState(
  state: unknown,
): state is ExpenseReportPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsExpenseReportState(
  state: unknown,
): asserts state is ExpenseReportPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: ExpenseReportGlobalState =
  ExpenseReport.utils.createState().global;

export const initialLocalState: ExpenseReportLocalState =
  ExpenseReport.utils.createState().local;

export function defaultGlobalState(): ExpenseReportGlobalState {
  return ExpenseReport.utils.createState().global;
}

export function defaultLocalState(): ExpenseReportLocalState {
  return ExpenseReport.utils.createState().local;
}

export function defaultPHState(): ExpenseReportPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<ExpenseReportGlobalState>,
): ExpenseReportGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<ExpenseReportLocalState>,
): ExpenseReportLocalState {
  return {
    ...defaultLocalState(),
    ...(state || {}),
  } as ExpenseReportLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<ExpenseReportGlobalState>,
  localState?: Partial<ExpenseReportLocalState>,
): ExpenseReportPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createExpenseReportDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<ExpenseReportGlobalState>;
    local?: Partial<ExpenseReportLocalState>;
  }>,
): ExpenseReportDocument {
  return ExpenseReport.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const ExpenseReportController = PHDocumentController.forDocumentModel<
  ExpenseReportPHState,
  ExpenseReportAction
>(ExpenseReport);
