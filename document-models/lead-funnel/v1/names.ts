/**
 * Version 1 of the Lead Funnel document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use LeadFunnelV1 and
 * DocumentOf<typeof LeadFunnelV1> from the model instead.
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
import { LeadFunnelV1, leadFunnelUpgradeManifest } from "../family.js";
import * as customUtils from "./utils.js";

export const LeadFunnel = LeadFunnelV1;

export const reducer = LeadFunnel.reducer;

export const actions = LeadFunnel.actions;

export const utils: DocumentModelUtils<LeadFunnelPHState> = {
  ...LeadFunnel.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  LeadFunnel.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } = leadFunnelUpgradeManifest;

export type LeadFunnelGlobalState = GlobalStateOf<typeof LeadFunnel>;

export type LeadFunnelLocalState = LocalStateOf<typeof LeadFunnel>;

export type LeadFunnelPHState = PHBaseState & {
  global: LeadFunnelGlobalState;
  local: LeadFunnelLocalState;
};

export type LeadFunnelDocument = PHDocument<LeadFunnelPHState>;

export const {
  setFunnelName,
  addLead,
  updateLead,
  moveLead,
  reorderLead,
  deleteLead,
  addActivity,
  deleteActivity,
  addTag,
  removeTag,
} = LeadFunnel.actions;

export type SetFunnelNameAction = ReturnType<typeof setFunnelName>;

export type AddLeadAction = ReturnType<typeof addLead>;

export type UpdateLeadAction = ReturnType<typeof updateLead>;

export type MoveLeadAction = ReturnType<typeof moveLead>;

export type ReorderLeadAction = ReturnType<typeof reorderLead>;

export type DeleteLeadAction = ReturnType<typeof deleteLead>;

export type AddActivityAction = ReturnType<typeof addActivity>;

export type DeleteActivityAction = ReturnType<typeof deleteActivity>;

export type AddTagAction = ReturnType<typeof addTag>;

export type RemoveTagAction = ReturnType<typeof removeTag>;

export type LeadFunnelFunnelAction = SetFunnelNameAction;

export interface LeadFunnelFunnelOperations {
  setFunnelNameOperation: (
    state: LeadFunnelGlobalState,
    action: SetFunnelNameAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const leadFunnelFunnelActions = { setFunnelName };

export type LeadFunnelLeadsAction =
  | AddLeadAction
  | UpdateLeadAction
  | MoveLeadAction
  | ReorderLeadAction
  | DeleteLeadAction;

export interface LeadFunnelLeadsOperations {
  addLeadOperation: (
    state: LeadFunnelGlobalState,
    action: AddLeadAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateLeadOperation: (
    state: LeadFunnelGlobalState,
    action: UpdateLeadAction,
    dispatch?: SignalDispatch,
  ) => void;
  moveLeadOperation: (
    state: LeadFunnelGlobalState,
    action: MoveLeadAction,
    dispatch?: SignalDispatch,
  ) => void;
  reorderLeadOperation: (
    state: LeadFunnelGlobalState,
    action: ReorderLeadAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteLeadOperation: (
    state: LeadFunnelGlobalState,
    action: DeleteLeadAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const leadFunnelLeadsActions = {
  addLead,
  updateLead,
  moveLead,
  reorderLead,
  deleteLead,
};

export type LeadFunnelActivitiesAction =
  | AddActivityAction
  | DeleteActivityAction;

export interface LeadFunnelActivitiesOperations {
  addActivityOperation: (
    state: LeadFunnelGlobalState,
    action: AddActivityAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteActivityOperation: (
    state: LeadFunnelGlobalState,
    action: DeleteActivityAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const leadFunnelActivitiesActions = { addActivity, deleteActivity };

export type LeadFunnelTagsAction = AddTagAction | RemoveTagAction;

export interface LeadFunnelTagsOperations {
  addTagOperation: (
    state: LeadFunnelGlobalState,
    action: AddTagAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeTagOperation: (
    state: LeadFunnelGlobalState,
    action: RemoveTagAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const leadFunnelTagsActions = { addTag, removeTag };

export type LeadFunnelAction =
  | LeadFunnelFunnelAction
  | LeadFunnelLeadsAction
  | LeadFunnelActivitiesAction
  | LeadFunnelTagsAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<LeadFunnelPHState> = LeadFunnel.utils;

export function isLeadFunnelDocument(
  document: unknown,
): document is LeadFunnelDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsLeadFunnelDocument(
  document: unknown,
): asserts document is LeadFunnelDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isLeadFunnelState(state: unknown): state is LeadFunnelPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsLeadFunnelState(
  state: unknown,
): asserts state is LeadFunnelPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: LeadFunnelGlobalState =
  LeadFunnel.utils.createState().global;

export const initialLocalState: LeadFunnelLocalState =
  LeadFunnel.utils.createState().local;

export function defaultGlobalState(): LeadFunnelGlobalState {
  return LeadFunnel.utils.createState().global;
}

export function defaultLocalState(): LeadFunnelLocalState {
  return LeadFunnel.utils.createState().local;
}

export function defaultPHState(): LeadFunnelPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<LeadFunnelGlobalState>,
): LeadFunnelGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<LeadFunnelLocalState>,
): LeadFunnelLocalState {
  return { ...defaultLocalState(), ...(state || {}) } as LeadFunnelLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<LeadFunnelGlobalState>,
  localState?: Partial<LeadFunnelLocalState>,
): LeadFunnelPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createLeadFunnelDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<LeadFunnelGlobalState>;
    local?: Partial<LeadFunnelLocalState>;
  }>,
): LeadFunnelDocument {
  return LeadFunnel.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const LeadFunnelController = PHDocumentController.forDocumentModel<
  LeadFunnelPHState,
  LeadFunnelAction
>(LeadFunnel);
