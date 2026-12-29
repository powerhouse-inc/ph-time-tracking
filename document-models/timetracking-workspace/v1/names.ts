/**
 * Version 1 of the TimetrackingWorkspace document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use TimetrackingWorkspaceV1 and
 * DocumentOf<typeof TimetrackingWorkspaceV1> from the model instead.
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
  TimetrackingWorkspaceV1,
  timetrackingWorkspaceUpgradeManifest,
} from "../family.js";
import * as customUtils from "./utils.js";

export const TimetrackingWorkspace = TimetrackingWorkspaceV1;

export const reducer = TimetrackingWorkspace.reducer;

export const actions = TimetrackingWorkspace.actions;

export const utils: DocumentModelUtils<TimetrackingWorkspacePHState> = {
  ...TimetrackingWorkspace.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  TimetrackingWorkspace.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } =
  timetrackingWorkspaceUpgradeManifest;

export type TimetrackingWorkspaceGlobalState = GlobalStateOf<
  typeof TimetrackingWorkspace
>;

export type TimetrackingWorkspaceLocalState = LocalStateOf<
  typeof TimetrackingWorkspace
>;

export type TimetrackingWorkspacePHState = PHBaseState & {
  global: TimetrackingWorkspaceGlobalState;
  local: TimetrackingWorkspaceLocalState;
};

export type TimetrackingWorkspaceDocument =
  PHDocument<TimetrackingWorkspacePHState>;

export const {
  setWorkspaceName,
  addMember,
  updateMember,
  setMemberRole,
  archiveMember,
  addClient,
  updateClient,
  archiveClient,
  addProject,
  updateProject,
  archiveProject,
} = TimetrackingWorkspace.actions;

export type SetWorkspaceNameAction = ReturnType<typeof setWorkspaceName>;

export type AddMemberAction = ReturnType<typeof addMember>;

export type UpdateMemberAction = ReturnType<typeof updateMember>;

export type SetMemberRoleAction = ReturnType<typeof setMemberRole>;

export type ArchiveMemberAction = ReturnType<typeof archiveMember>;

export type AddClientAction = ReturnType<typeof addClient>;

export type UpdateClientAction = ReturnType<typeof updateClient>;

export type ArchiveClientAction = ReturnType<typeof archiveClient>;

export type AddProjectAction = ReturnType<typeof addProject>;

export type UpdateProjectAction = ReturnType<typeof updateProject>;

export type ArchiveProjectAction = ReturnType<typeof archiveProject>;

export type TimetrackingWorkspaceManagementAction =
  | SetWorkspaceNameAction
  | AddMemberAction
  | UpdateMemberAction
  | SetMemberRoleAction
  | ArchiveMemberAction
  | AddClientAction
  | UpdateClientAction
  | ArchiveClientAction
  | AddProjectAction
  | UpdateProjectAction
  | ArchiveProjectAction;

export interface TimetrackingWorkspaceManagementOperations {
  setWorkspaceNameOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: SetWorkspaceNameAction,
    dispatch?: SignalDispatch,
  ) => void;
  addMemberOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: AddMemberAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateMemberOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: UpdateMemberAction,
    dispatch?: SignalDispatch,
  ) => void;
  setMemberRoleOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: SetMemberRoleAction,
    dispatch?: SignalDispatch,
  ) => void;
  archiveMemberOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: ArchiveMemberAction,
    dispatch?: SignalDispatch,
  ) => void;
  addClientOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: AddClientAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateClientOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: UpdateClientAction,
    dispatch?: SignalDispatch,
  ) => void;
  archiveClientOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: ArchiveClientAction,
    dispatch?: SignalDispatch,
  ) => void;
  addProjectOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: AddProjectAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateProjectOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: UpdateProjectAction,
    dispatch?: SignalDispatch,
  ) => void;
  archiveProjectOperation: (
    state: TimetrackingWorkspaceGlobalState,
    action: ArchiveProjectAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const timetrackingWorkspaceManagementActions = {
  setWorkspaceName,
  addMember,
  updateMember,
  setMemberRole,
  archiveMember,
  addClient,
  updateClient,
  archiveClient,
  addProject,
  updateProject,
  archiveProject,
};

export type TimetrackingWorkspaceAction = TimetrackingWorkspaceManagementAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<TimetrackingWorkspacePHState> =
  TimetrackingWorkspace.utils;

export function isTimetrackingWorkspaceDocument(
  document: unknown,
): document is TimetrackingWorkspaceDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsTimetrackingWorkspaceDocument(
  document: unknown,
): asserts document is TimetrackingWorkspaceDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isTimetrackingWorkspaceState(
  state: unknown,
): state is TimetrackingWorkspacePHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsTimetrackingWorkspaceState(
  state: unknown,
): asserts state is TimetrackingWorkspacePHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: TimetrackingWorkspaceGlobalState =
  TimetrackingWorkspace.utils.createState().global;

export const initialLocalState: TimetrackingWorkspaceLocalState =
  TimetrackingWorkspace.utils.createState().local;

export function defaultGlobalState(): TimetrackingWorkspaceGlobalState {
  return TimetrackingWorkspace.utils.createState().global;
}

export function defaultLocalState(): TimetrackingWorkspaceLocalState {
  return TimetrackingWorkspace.utils.createState().local;
}

export function defaultPHState(): TimetrackingWorkspacePHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<TimetrackingWorkspaceGlobalState>,
): TimetrackingWorkspaceGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<TimetrackingWorkspaceLocalState>,
): TimetrackingWorkspaceLocalState {
  return {
    ...defaultLocalState(),
    ...(state || {}),
  } as TimetrackingWorkspaceLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<TimetrackingWorkspaceGlobalState>,
  localState?: Partial<TimetrackingWorkspaceLocalState>,
): TimetrackingWorkspacePHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createTimetrackingWorkspaceDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<TimetrackingWorkspaceGlobalState>;
    local?: Partial<TimetrackingWorkspaceLocalState>;
  }>,
): TimetrackingWorkspaceDocument {
  return TimetrackingWorkspace.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const TimetrackingWorkspaceController =
  PHDocumentController.forDocumentModel<
    TimetrackingWorkspacePHState,
    TimetrackingWorkspaceAction
  >(TimetrackingWorkspace);
