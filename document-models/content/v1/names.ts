/**
 * Version 1 of the Content document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use ContentV1 and
 * DocumentOf<typeof ContentV1> from the model instead.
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
import { ContentV1, contentUpgradeManifest } from "../family.js";
import * as customUtils from "./utils.js";

export const Content = ContentV1;

export const reducer = Content.reducer;

export const actions = Content.actions;

export const utils: DocumentModelUtils<ContentPHState> = {
  ...Content.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  Content.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } = contentUpgradeManifest;

export type ContentGlobalState = GlobalStateOf<typeof Content>;

export type ContentLocalState = LocalStateOf<typeof Content>;

export type ContentPHState = PHBaseState & {
  global: ContentGlobalState;
  local: ContentLocalState;
};

export type ContentDocument = PHDocument<ContentPHState>;

export const {
  setTitle,
  setBrief,
  setFormat,
  setChannels,
  setTargetDate,
  setDraftUrl,
  setCampaign,
  addAssetLink,
  updateAssetLink,
  removeAssetLink,
  assignOwner,
  advanceStage,
  publish,
  park,
  kill,
  resume,
} = Content.actions;

export type SetTitleAction = ReturnType<typeof setTitle>;

export type SetBriefAction = ReturnType<typeof setBrief>;

export type SetFormatAction = ReturnType<typeof setFormat>;

export type SetChannelsAction = ReturnType<typeof setChannels>;

export type SetTargetDateAction = ReturnType<typeof setTargetDate>;

export type SetDraftUrlAction = ReturnType<typeof setDraftUrl>;

export type SetCampaignAction = ReturnType<typeof setCampaign>;

export type AddAssetLinkAction = ReturnType<typeof addAssetLink>;

export type UpdateAssetLinkAction = ReturnType<typeof updateAssetLink>;

export type RemoveAssetLinkAction = ReturnType<typeof removeAssetLink>;

export type AssignOwnerAction = ReturnType<typeof assignOwner>;

export type AdvanceStageAction = ReturnType<typeof advanceStage>;

export type PublishAction = ReturnType<typeof publish>;

export type ParkAction = ReturnType<typeof park>;

export type KillAction = ReturnType<typeof kill>;

export type ResumeAction = ReturnType<typeof resume>;

export type ContentDefinitionAction =
  | SetTitleAction
  | SetBriefAction
  | SetFormatAction
  | SetChannelsAction
  | SetTargetDateAction
  | SetDraftUrlAction
  | SetCampaignAction
  | AddAssetLinkAction
  | UpdateAssetLinkAction
  | RemoveAssetLinkAction;

export interface ContentDefinitionOperations {
  setTitleOperation: (
    state: ContentGlobalState,
    action: SetTitleAction,
    dispatch?: SignalDispatch,
  ) => void;
  setBriefOperation: (
    state: ContentGlobalState,
    action: SetBriefAction,
    dispatch?: SignalDispatch,
  ) => void;
  setFormatOperation: (
    state: ContentGlobalState,
    action: SetFormatAction,
    dispatch?: SignalDispatch,
  ) => void;
  setChannelsOperation: (
    state: ContentGlobalState,
    action: SetChannelsAction,
    dispatch?: SignalDispatch,
  ) => void;
  setTargetDateOperation: (
    state: ContentGlobalState,
    action: SetTargetDateAction,
    dispatch?: SignalDispatch,
  ) => void;
  setDraftUrlOperation: (
    state: ContentGlobalState,
    action: SetDraftUrlAction,
    dispatch?: SignalDispatch,
  ) => void;
  setCampaignOperation: (
    state: ContentGlobalState,
    action: SetCampaignAction,
    dispatch?: SignalDispatch,
  ) => void;
  addAssetLinkOperation: (
    state: ContentGlobalState,
    action: AddAssetLinkAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateAssetLinkOperation: (
    state: ContentGlobalState,
    action: UpdateAssetLinkAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeAssetLinkOperation: (
    state: ContentGlobalState,
    action: RemoveAssetLinkAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const contentDefinitionActions = {
  setTitle,
  setBrief,
  setFormat,
  setChannels,
  setTargetDate,
  setDraftUrl,
  setCampaign,
  addAssetLink,
  updateAssetLink,
  removeAssetLink,
};

export type ContentLifecycleAction =
  | AssignOwnerAction
  | AdvanceStageAction
  | PublishAction
  | ParkAction
  | KillAction
  | ResumeAction;

export interface ContentLifecycleOperations {
  assignOwnerOperation: (
    state: ContentGlobalState,
    action: AssignOwnerAction,
    dispatch?: SignalDispatch,
  ) => void;
  advanceStageOperation: (
    state: ContentGlobalState,
    action: AdvanceStageAction,
    dispatch?: SignalDispatch,
  ) => void;
  publishOperation: (
    state: ContentGlobalState,
    action: PublishAction,
    dispatch?: SignalDispatch,
  ) => void;
  parkOperation: (
    state: ContentGlobalState,
    action: ParkAction,
    dispatch?: SignalDispatch,
  ) => void;
  killOperation: (
    state: ContentGlobalState,
    action: KillAction,
    dispatch?: SignalDispatch,
  ) => void;
  resumeOperation: (
    state: ContentGlobalState,
    action: ResumeAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const contentLifecycleActions = {
  assignOwner,
  advanceStage,
  publish,
  park,
  kill,
  resume,
};

export type ContentAction = ContentDefinitionAction | ContentLifecycleAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<ContentPHState> = Content.utils;

export function isContentDocument(
  document: unknown,
): document is ContentDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsContentDocument(
  document: unknown,
): asserts document is ContentDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isContentState(state: unknown): state is ContentPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsContentState(
  state: unknown,
): asserts state is ContentPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: ContentGlobalState =
  Content.utils.createState().global;

export const initialLocalState: ContentLocalState =
  Content.utils.createState().local;

export function defaultGlobalState(): ContentGlobalState {
  return Content.utils.createState().global;
}

export function defaultLocalState(): ContentLocalState {
  return Content.utils.createState().local;
}

export function defaultPHState(): ContentPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<ContentGlobalState>,
): ContentGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<ContentLocalState>,
): ContentLocalState {
  return { ...defaultLocalState(), ...(state || {}) } as ContentLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<ContentGlobalState>,
  localState?: Partial<ContentLocalState>,
): ContentPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createContentDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<ContentGlobalState>;
    local?: Partial<ContentLocalState>;
  }>,
): ContentDocument {
  return Content.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const ContentController = PHDocumentController.forDocumentModel<
  ContentPHState,
  ContentAction
>(Content);
