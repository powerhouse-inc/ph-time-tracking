/**
 * Version 1 of the Billing Statement document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use BillingStatementV1 and
 * DocumentOf<typeof BillingStatementV1> from the model instead.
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
  BillingStatementV1,
  billingStatementUpgradeManifest,
} from "../family.js";
import * as customUtils from "./utils.js";

export const BillingStatement = BillingStatementV1;

export const reducer = BillingStatement.reducer;

export const actions = BillingStatement.actions;

export const utils: DocumentModelUtils<BillingStatementPHState> = {
  ...BillingStatement.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  BillingStatement.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } =
  billingStatementUpgradeManifest;

export type BillingStatementGlobalState = GlobalStateOf<
  typeof BillingStatement
>;

export type BillingStatementLocalState = LocalStateOf<typeof BillingStatement>;

export type BillingStatementPHState = PHBaseState & {
  global: BillingStatementGlobalState;
  local: BillingStatementLocalState;
};

export type BillingStatementDocument = PHDocument<BillingStatementPHState>;

export const {
  editBillingStatement,
  editContributor,
  editStatus,
  addLineItem,
  editLineItem,
  deleteLineItem,
  editLineItemTag,
} = BillingStatement.actions;

export type EditBillingStatementAction = ReturnType<
  typeof editBillingStatement
>;

export type EditContributorAction = ReturnType<typeof editContributor>;

export type EditStatusAction = ReturnType<typeof editStatus>;

export type AddLineItemAction = ReturnType<typeof addLineItem>;

export type EditLineItemAction = ReturnType<typeof editLineItem>;

export type DeleteLineItemAction = ReturnType<typeof deleteLineItem>;

export type EditLineItemTagAction = ReturnType<typeof editLineItemTag>;

export type BillingStatementGeneralAction =
  | EditBillingStatementAction
  | EditContributorAction
  | EditStatusAction;

export interface BillingStatementGeneralOperations {
  editBillingStatementOperation: (
    state: BillingStatementGlobalState,
    action: EditBillingStatementAction,
    dispatch?: SignalDispatch,
  ) => void;
  editContributorOperation: (
    state: BillingStatementGlobalState,
    action: EditContributorAction,
    dispatch?: SignalDispatch,
  ) => void;
  editStatusOperation: (
    state: BillingStatementGlobalState,
    action: EditStatusAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const billingStatementGeneralActions = {
  editBillingStatement,
  editContributor,
  editStatus,
};

export type BillingStatementLineItemsAction =
  | AddLineItemAction
  | EditLineItemAction
  | DeleteLineItemAction;

export interface BillingStatementLineItemsOperations {
  addLineItemOperation: (
    state: BillingStatementGlobalState,
    action: AddLineItemAction,
    dispatch?: SignalDispatch,
  ) => void;
  editLineItemOperation: (
    state: BillingStatementGlobalState,
    action: EditLineItemAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteLineItemOperation: (
    state: BillingStatementGlobalState,
    action: DeleteLineItemAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const billingStatementLineItemsActions = {
  addLineItem,
  editLineItem,
  deleteLineItem,
};

export type BillingStatementTagsAction = EditLineItemTagAction;

export interface BillingStatementTagsOperations {
  editLineItemTagOperation: (
    state: BillingStatementGlobalState,
    action: EditLineItemTagAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const billingStatementTagsActions = { editLineItemTag };

export type BillingStatementAction =
  | BillingStatementGeneralAction
  | BillingStatementLineItemsAction
  | BillingStatementTagsAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<BillingStatementPHState> =
  BillingStatement.utils;

export function isBillingStatementDocument(
  document: unknown,
): document is BillingStatementDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsBillingStatementDocument(
  document: unknown,
): asserts document is BillingStatementDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isBillingStatementState(
  state: unknown,
): state is BillingStatementPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsBillingStatementState(
  state: unknown,
): asserts state is BillingStatementPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: BillingStatementGlobalState =
  BillingStatement.utils.createState().global;

export const initialLocalState: BillingStatementLocalState =
  BillingStatement.utils.createState().local;

export function defaultGlobalState(): BillingStatementGlobalState {
  return BillingStatement.utils.createState().global;
}

export function defaultLocalState(): BillingStatementLocalState {
  return BillingStatement.utils.createState().local;
}

export function defaultPHState(): BillingStatementPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<BillingStatementGlobalState>,
): BillingStatementGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<BillingStatementLocalState>,
): BillingStatementLocalState {
  return {
    ...defaultLocalState(),
    ...(state || {}),
  } as BillingStatementLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<BillingStatementGlobalState>,
  localState?: Partial<BillingStatementLocalState>,
): BillingStatementPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createBillingStatementDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<BillingStatementGlobalState>;
    local?: Partial<BillingStatementLocalState>;
  }>,
): BillingStatementDocument {
  return BillingStatement.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const BillingStatementController = PHDocumentController.forDocumentModel<
  BillingStatementPHState,
  BillingStatementAction
>(BillingStatement);
