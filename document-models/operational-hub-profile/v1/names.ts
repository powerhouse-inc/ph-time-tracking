/**
 * Version 1 of the OperationalHubProfile document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use OperationalHubProfileV1 and
 * DocumentOf<typeof OperationalHubProfileV1> from the model instead.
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
  OperationalHubProfileV1,
  operationalHubProfileUpgradeManifest,
} from "../family.js";
import * as customUtils from "./utils.js";

export const OperationalHubProfile = OperationalHubProfileV1;

export const reducer = OperationalHubProfile.reducer;

export const actions = OperationalHubProfile.actions;

export const utils: DocumentModelUtils<OperationalHubProfilePHState> = {
  ...OperationalHubProfile.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  OperationalHubProfile.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } =
  operationalHubProfileUpgradeManifest;

export type OperationalHubProfileGlobalState = GlobalStateOf<
  typeof OperationalHubProfile
>;

export type OperationalHubProfileLocalState = LocalStateOf<
  typeof OperationalHubProfile
>;

export type OperationalHubProfilePHState = PHBaseState & {
  global: OperationalHubProfileGlobalState;
  local: OperationalHubProfileLocalState;
};

export type OperationalHubProfileDocument =
  PHDocument<OperationalHubProfilePHState>;

export const {
  setOperationalHubName,
  setOperatorTeam,
  addSubteam,
  removeSubteam,
} = OperationalHubProfile.actions;

export type SetOperationalHubNameAction = ReturnType<
  typeof setOperationalHubName
>;

export type SetOperatorTeamAction = ReturnType<typeof setOperatorTeam>;

export type AddSubteamAction = ReturnType<typeof addSubteam>;

export type RemoveSubteamAction = ReturnType<typeof removeSubteam>;

export type OperationalHubProfileConfigurationAction =
  | SetOperationalHubNameAction
  | SetOperatorTeamAction
  | AddSubteamAction
  | RemoveSubteamAction;

export interface OperationalHubProfileConfigurationOperations {
  setOperationalHubNameOperation: (
    state: OperationalHubProfileGlobalState,
    action: SetOperationalHubNameAction,
    dispatch?: SignalDispatch,
  ) => void;
  setOperatorTeamOperation: (
    state: OperationalHubProfileGlobalState,
    action: SetOperatorTeamAction,
    dispatch?: SignalDispatch,
  ) => void;
  addSubteamOperation: (
    state: OperationalHubProfileGlobalState,
    action: AddSubteamAction,
    dispatch?: SignalDispatch,
  ) => void;
  removeSubteamOperation: (
    state: OperationalHubProfileGlobalState,
    action: RemoveSubteamAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const operationalHubProfileConfigurationActions = {
  setOperationalHubName,
  setOperatorTeam,
  addSubteam,
  removeSubteam,
};

export type OperationalHubProfileAction =
  OperationalHubProfileConfigurationAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<OperationalHubProfilePHState> =
  OperationalHubProfile.utils;

export function isOperationalHubProfileDocument(
  document: unknown,
): document is OperationalHubProfileDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsOperationalHubProfileDocument(
  document: unknown,
): asserts document is OperationalHubProfileDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isOperationalHubProfileState(
  state: unknown,
): state is OperationalHubProfilePHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsOperationalHubProfileState(
  state: unknown,
): asserts state is OperationalHubProfilePHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: OperationalHubProfileGlobalState =
  OperationalHubProfile.utils.createState().global;

export const initialLocalState: OperationalHubProfileLocalState =
  OperationalHubProfile.utils.createState().local;

export function defaultGlobalState(): OperationalHubProfileGlobalState {
  return OperationalHubProfile.utils.createState().global;
}

export function defaultLocalState(): OperationalHubProfileLocalState {
  return OperationalHubProfile.utils.createState().local;
}

export function defaultPHState(): OperationalHubProfilePHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<OperationalHubProfileGlobalState>,
): OperationalHubProfileGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<OperationalHubProfileLocalState>,
): OperationalHubProfileLocalState {
  return {
    ...defaultLocalState(),
    ...(state || {}),
  } as OperationalHubProfileLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<OperationalHubProfileGlobalState>,
  localState?: Partial<OperationalHubProfileLocalState>,
): OperationalHubProfilePHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createOperationalHubProfileDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<OperationalHubProfileGlobalState>;
    local?: Partial<OperationalHubProfileLocalState>;
  }>,
): OperationalHubProfileDocument {
  return OperationalHubProfile.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const OperationalHubProfileController =
  PHDocumentController.forDocumentModel<
    OperationalHubProfilePHState,
    OperationalHubProfileAction
  >(OperationalHubProfile);
