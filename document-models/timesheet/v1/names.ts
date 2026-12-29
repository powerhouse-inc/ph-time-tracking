/**
 * Version 1 of the Timesheet document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use TimesheetV1 and
 * DocumentOf<typeof TimesheetV1> from the model instead.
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
import { TimesheetV1, timesheetUpgradeManifest } from "../family.js";
import * as customUtils from "./utils.js";

export const Timesheet = TimesheetV1;

export const reducer = Timesheet.reducer;

export const actions = Timesheet.actions;

export const utils: DocumentModelUtils<TimesheetPHState> = {
  ...Timesheet.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  Timesheet.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } = timesheetUpgradeManifest;

export type TimesheetGlobalState = GlobalStateOf<typeof Timesheet>;

export type TimesheetLocalState = LocalStateOf<typeof Timesheet>;

export type TimesheetPHState = PHBaseState & {
  global: TimesheetGlobalState;
  local: TimesheetLocalState;
};

export type TimesheetDocument = PHDocument<TimesheetPHState>;

export const {
  setOwner,
  startTimer,
  stopTimer,
  discardTimer,
  addEntry,
  updateEntry,
  deleteEntry,
} = Timesheet.actions;

export type SetOwnerAction = ReturnType<typeof setOwner>;

export type StartTimerAction = ReturnType<typeof startTimer>;

export type StopTimerAction = ReturnType<typeof stopTimer>;

export type DiscardTimerAction = ReturnType<typeof discardTimer>;

export type AddEntryAction = ReturnType<typeof addEntry>;

export type UpdateEntryAction = ReturnType<typeof updateEntry>;

export type DeleteEntryAction = ReturnType<typeof deleteEntry>;

export type TimesheetTrackingAction =
  | SetOwnerAction
  | StartTimerAction
  | StopTimerAction
  | DiscardTimerAction
  | AddEntryAction
  | UpdateEntryAction
  | DeleteEntryAction;

export interface TimesheetTrackingOperations {
  setOwnerOperation: (
    state: TimesheetGlobalState,
    action: SetOwnerAction,
    dispatch?: SignalDispatch,
  ) => void;
  startTimerOperation: (
    state: TimesheetGlobalState,
    action: StartTimerAction,
    dispatch?: SignalDispatch,
  ) => void;
  stopTimerOperation: (
    state: TimesheetGlobalState,
    action: StopTimerAction,
    dispatch?: SignalDispatch,
  ) => void;
  discardTimerOperation: (
    state: TimesheetGlobalState,
    action: DiscardTimerAction,
    dispatch?: SignalDispatch,
  ) => void;
  addEntryOperation: (
    state: TimesheetGlobalState,
    action: AddEntryAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateEntryOperation: (
    state: TimesheetGlobalState,
    action: UpdateEntryAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteEntryOperation: (
    state: TimesheetGlobalState,
    action: DeleteEntryAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const timesheetTrackingActions = {
  setOwner,
  startTimer,
  stopTimer,
  discardTimer,
  addEntry,
  updateEntry,
  deleteEntry,
};

export type TimesheetAction = TimesheetTrackingAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<TimesheetPHState> = Timesheet.utils;

export function isTimesheetDocument(
  document: unknown,
): document is TimesheetDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsTimesheetDocument(
  document: unknown,
): asserts document is TimesheetDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isTimesheetState(state: unknown): state is TimesheetPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsTimesheetState(
  state: unknown,
): asserts state is TimesheetPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: TimesheetGlobalState =
  Timesheet.utils.createState().global;

export const initialLocalState: TimesheetLocalState =
  Timesheet.utils.createState().local;

export function defaultGlobalState(): TimesheetGlobalState {
  return Timesheet.utils.createState().global;
}

export function defaultLocalState(): TimesheetLocalState {
  return Timesheet.utils.createState().local;
}

export function defaultPHState(): TimesheetPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<TimesheetGlobalState>,
): TimesheetGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<TimesheetLocalState>,
): TimesheetLocalState {
  return { ...defaultLocalState(), ...(state || {}) } as TimesheetLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<TimesheetGlobalState>,
  localState?: Partial<TimesheetLocalState>,
): TimesheetPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createTimesheetDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<TimesheetGlobalState>;
    local?: Partial<TimesheetLocalState>;
  }>,
): TimesheetDocument {
  return Timesheet.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const TimesheetController = PHDocumentController.forDocumentModel<
  TimesheetPHState,
  TimesheetAction
>(Timesheet);
