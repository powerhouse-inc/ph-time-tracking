/**
 * Version 1 of the Survey document model, under the names
 * its generated code exported, for the editors, processors and tests that
 * use them. The model and what reads it, from ../family.ts.
 * Written by ph migrate. New code can use SurveyV1 and
 * DocumentOf<typeof SurveyV1> from the model instead.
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
import { SurveyV1, surveyUpgradeManifest } from "../family.js";
import * as customUtils from "./utils.js";

export const Survey = SurveyV1;

export const reducer = Survey.reducer;

export const actions = Survey.actions;

export const utils: DocumentModelUtils<SurveyPHState> = {
  ...Survey.utils,
  ...customUtils,
};

/**
 * The stored specification, as the generated code exported it: the model's
 * documentModel.global without the base state that object also carries.
 */
const { id, name, author, extension, description, specifications } =
  Survey.documentModel.global;
export const documentModel = {
  id,
  name,
  author,
  extension,
  description,
  specifications,
};

export const { supportedVersions, latestVersion } = surveyUpgradeManifest;

export type SurveyGlobalState = GlobalStateOf<typeof Survey>;

export type SurveyLocalState = LocalStateOf<typeof Survey>;

export type SurveyPHState = PHBaseState & {
  global: SurveyGlobalState;
  local: SurveyLocalState;
};

export type SurveyDocument = PHDocument<SurveyPHState>;

export const {
  setTitle,
  setDescription,
  setSurveyKind,
  setRecipient,
  addSection,
  updateSection,
  deleteSection,
  reorderSections,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  moveQuestion,
  reorderQuestions,
  publishSurvey,
  closeSurvey,
  reopenSurvey,
  regenerateShareToken,
  addResponse,
  deleteResponse,
} = Survey.actions;

export type SetTitleAction = ReturnType<typeof setTitle>;

export type SetDescriptionAction = ReturnType<typeof setDescription>;

export type SetSurveyKindAction = ReturnType<typeof setSurveyKind>;

export type SetRecipientAction = ReturnType<typeof setRecipient>;

export type AddSectionAction = ReturnType<typeof addSection>;

export type UpdateSectionAction = ReturnType<typeof updateSection>;

export type DeleteSectionAction = ReturnType<typeof deleteSection>;

export type ReorderSectionsAction = ReturnType<typeof reorderSections>;

export type AddQuestionAction = ReturnType<typeof addQuestion>;

export type UpdateQuestionAction = ReturnType<typeof updateQuestion>;

export type DeleteQuestionAction = ReturnType<typeof deleteQuestion>;

export type MoveQuestionAction = ReturnType<typeof moveQuestion>;

export type ReorderQuestionsAction = ReturnType<typeof reorderQuestions>;

export type PublishSurveyAction = ReturnType<typeof publishSurvey>;

export type CloseSurveyAction = ReturnType<typeof closeSurvey>;

export type ReopenSurveyAction = ReturnType<typeof reopenSurvey>;

export type RegenerateShareTokenAction = ReturnType<
  typeof regenerateShareToken
>;

export type AddResponseAction = ReturnType<typeof addResponse>;

export type DeleteResponseAction = ReturnType<typeof deleteResponse>;

export type SurveyDefinitionAction =
  | SetTitleAction
  | SetDescriptionAction
  | SetSurveyKindAction
  | SetRecipientAction
  | AddSectionAction
  | UpdateSectionAction
  | DeleteSectionAction
  | ReorderSectionsAction
  | AddQuestionAction
  | UpdateQuestionAction
  | DeleteQuestionAction
  | MoveQuestionAction
  | ReorderQuestionsAction;

export interface SurveyDefinitionOperations {
  setTitleOperation: (
    state: SurveyGlobalState,
    action: SetTitleAction,
    dispatch?: SignalDispatch,
  ) => void;
  setDescriptionOperation: (
    state: SurveyGlobalState,
    action: SetDescriptionAction,
    dispatch?: SignalDispatch,
  ) => void;
  setSurveyKindOperation: (
    state: SurveyGlobalState,
    action: SetSurveyKindAction,
    dispatch?: SignalDispatch,
  ) => void;
  setRecipientOperation: (
    state: SurveyGlobalState,
    action: SetRecipientAction,
    dispatch?: SignalDispatch,
  ) => void;
  addSectionOperation: (
    state: SurveyGlobalState,
    action: AddSectionAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateSectionOperation: (
    state: SurveyGlobalState,
    action: UpdateSectionAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteSectionOperation: (
    state: SurveyGlobalState,
    action: DeleteSectionAction,
    dispatch?: SignalDispatch,
  ) => void;
  reorderSectionsOperation: (
    state: SurveyGlobalState,
    action: ReorderSectionsAction,
    dispatch?: SignalDispatch,
  ) => void;
  addQuestionOperation: (
    state: SurveyGlobalState,
    action: AddQuestionAction,
    dispatch?: SignalDispatch,
  ) => void;
  updateQuestionOperation: (
    state: SurveyGlobalState,
    action: UpdateQuestionAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteQuestionOperation: (
    state: SurveyGlobalState,
    action: DeleteQuestionAction,
    dispatch?: SignalDispatch,
  ) => void;
  moveQuestionOperation: (
    state: SurveyGlobalState,
    action: MoveQuestionAction,
    dispatch?: SignalDispatch,
  ) => void;
  reorderQuestionsOperation: (
    state: SurveyGlobalState,
    action: ReorderQuestionsAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const surveyDefinitionActions = {
  setTitle,
  setDescription,
  setSurveyKind,
  setRecipient,
  addSection,
  updateSection,
  deleteSection,
  reorderSections,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  moveQuestion,
  reorderQuestions,
};

export type SurveyPublishingAction =
  | PublishSurveyAction
  | CloseSurveyAction
  | ReopenSurveyAction
  | RegenerateShareTokenAction;

export interface SurveyPublishingOperations {
  publishSurveyOperation: (
    state: SurveyGlobalState,
    action: PublishSurveyAction,
    dispatch?: SignalDispatch,
  ) => void;
  closeSurveyOperation: (
    state: SurveyGlobalState,
    action: CloseSurveyAction,
    dispatch?: SignalDispatch,
  ) => void;
  reopenSurveyOperation: (
    state: SurveyGlobalState,
    action: ReopenSurveyAction,
    dispatch?: SignalDispatch,
  ) => void;
  regenerateShareTokenOperation: (
    state: SurveyGlobalState,
    action: RegenerateShareTokenAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const surveyPublishingActions = {
  publishSurvey,
  closeSurvey,
  reopenSurvey,
  regenerateShareToken,
};

export type SurveyResponsesAction = AddResponseAction | DeleteResponseAction;

export interface SurveyResponsesOperations {
  addResponseOperation: (
    state: SurveyGlobalState,
    action: AddResponseAction,
    dispatch?: SignalDispatch,
  ) => void;
  deleteResponseOperation: (
    state: SurveyGlobalState,
    action: DeleteResponseAction,
    dispatch?: SignalDispatch,
  ) => void;
}

export const surveyResponsesActions = { addResponse, deleteResponse };

export type SurveyAction =
  | SurveyDefinitionAction
  | SurveyPublishingAction
  | SurveyResponsesAction;

// Assertion functions need an explicitly typed receiver.
const modelUtils: DocumentModelUtils<SurveyPHState> = Survey.utils;

export function isSurveyDocument(
  document: unknown,
): document is SurveyDocument {
  return modelUtils.isDocumentOfType(document);
}

export function assertIsSurveyDocument(
  document: unknown,
): asserts document is SurveyDocument {
  modelUtils.assertIsDocumentOfType(document);
}

export function isSurveyState(state: unknown): state is SurveyPHState {
  return modelUtils.isStateOfType(state);
}

export function assertIsSurveyState(
  state: unknown,
): asserts state is SurveyPHState {
  modelUtils.assertIsStateOfType(state);
}

export const initialGlobalState: SurveyGlobalState =
  Survey.utils.createState().global;

export const initialLocalState: SurveyLocalState =
  Survey.utils.createState().local;

export function defaultGlobalState(): SurveyGlobalState {
  return Survey.utils.createState().global;
}

export function defaultLocalState(): SurveyLocalState {
  return Survey.utils.createState().local;
}

export function defaultPHState(): SurveyPHState {
  return {
    ...defaultBaseState(),
    global: defaultGlobalState(),
    local: defaultLocalState(),
  };
}

export function createGlobalState(
  state?: Partial<SurveyGlobalState>,
): SurveyGlobalState {
  return { ...defaultGlobalState(), ...(state || {}) };
}

export function createLocalState(
  state?: Partial<SurveyLocalState>,
): SurveyLocalState {
  return { ...defaultLocalState(), ...(state || {}) } as SurveyLocalState;
}

export function createState(
  baseState?: Partial<PHBaseState>,
  globalState?: Partial<SurveyGlobalState>,
  localState?: Partial<SurveyLocalState>,
): SurveyPHState {
  return {
    ...createBaseState(baseState?.auth, baseState?.document),
    global: createGlobalState(globalState),
    local: createLocalState(localState),
  };
}

export function createSurveyDocument(
  state?: Partial<{
    auth?: Partial<PHAuthState>;
    document?: Partial<PHDocumentState>;
    global?: Partial<SurveyGlobalState>;
    local?: Partial<SurveyLocalState>;
  }>,
): SurveyDocument {
  return Survey.utils.createDocument(
    createState(
      createBaseState(state?.auth, { version: 1, ...state?.document }),
      state?.global,
      state?.local,
    ),
  );
}

export const SurveyController = PHDocumentController.forDocumentModel<
  SurveyPHState,
  SurveyAction
>(Survey);
