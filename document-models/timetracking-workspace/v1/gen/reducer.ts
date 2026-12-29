import type { Reducer, StateReducer } from "document-model";
import { createReducer, isDocumentAction } from "document-model";
import type { TimetrackingWorkspacePHState } from "document-models/timetracking-workspace/v1";
import type {
  AddClientAction,
  AddMemberAction,
  AddProjectAction,
  ArchiveClientAction,
  ArchiveMemberAction,
  ArchiveProjectAction,
  SetMemberRoleAction,
  SetWorkspaceNameAction,
  UpdateClientAction,
  UpdateMemberAction,
  UpdateProjectAction,
} from "./management/actions.js";

import { timetrackingWorkspaceManagementOperations } from "../src/reducers/management.js";

import {
  AddClientInputSchema,
  AddMemberInputSchema,
  AddProjectInputSchema,
  ArchiveClientInputSchema,
  ArchiveMemberInputSchema,
  ArchiveProjectInputSchema,
  SetMemberRoleInputSchema,
  SetWorkspaceNameInputSchema,
  UpdateClientInputSchema,
  UpdateMemberInputSchema,
  UpdateProjectInputSchema,
} from "./schema/zod.js";

const schemaMemo = new Map<() => unknown, unknown>();

function memoizedSchema<T>(makeSchema: () => T): T {
  let schema = schemaMemo.get(makeSchema) as T | undefined;
  if (schema === undefined) {
    schema = makeSchema();
    schemaMemo.set(makeSchema, schema);
  }
  return schema;
}

const stateReducer: StateReducer<TimetrackingWorkspacePHState> = (
  state,
  action,
  dispatch,
) => {
  if (isDocumentAction(action)) {
    return state;
  }
  switch (action.type) {
    case "SET_WORKSPACE_NAME": {
      memoizedSchema(SetWorkspaceNameInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.setWorkspaceNameOperation(
        state.global,
        action as SetWorkspaceNameAction,
        dispatch,
      );

      break;
    }

    case "ADD_MEMBER": {
      memoizedSchema(AddMemberInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.addMemberOperation(
        state.global,
        action as AddMemberAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_MEMBER": {
      memoizedSchema(UpdateMemberInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.updateMemberOperation(
        state.global,
        action as UpdateMemberAction,
        dispatch,
      );

      break;
    }

    case "SET_MEMBER_ROLE": {
      memoizedSchema(SetMemberRoleInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.setMemberRoleOperation(
        state.global,
        action as SetMemberRoleAction,
        dispatch,
      );

      break;
    }

    case "ARCHIVE_MEMBER": {
      memoizedSchema(ArchiveMemberInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.archiveMemberOperation(
        state.global,
        action as ArchiveMemberAction,
        dispatch,
      );

      break;
    }

    case "ADD_CLIENT": {
      memoizedSchema(AddClientInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.addClientOperation(
        state.global,
        action as AddClientAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_CLIENT": {
      memoizedSchema(UpdateClientInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.updateClientOperation(
        state.global,
        action as UpdateClientAction,
        dispatch,
      );

      break;
    }

    case "ARCHIVE_CLIENT": {
      memoizedSchema(ArchiveClientInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.archiveClientOperation(
        state.global,
        action as ArchiveClientAction,
        dispatch,
      );

      break;
    }

    case "ADD_PROJECT": {
      memoizedSchema(AddProjectInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.addProjectOperation(
        state.global,
        action as AddProjectAction,
        dispatch,
      );

      break;
    }

    case "UPDATE_PROJECT": {
      memoizedSchema(UpdateProjectInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.updateProjectOperation(
        state.global,
        action as UpdateProjectAction,
        dispatch,
      );

      break;
    }

    case "ARCHIVE_PROJECT": {
      memoizedSchema(ArchiveProjectInputSchema).parse(action.input);

      timetrackingWorkspaceManagementOperations.archiveProjectOperation(
        state.global,
        action as ArchiveProjectAction,
        dispatch,
      );

      break;
    }

    default:
      return state;
  }
};

export const reducer: Reducer<TimetrackingWorkspacePHState> =
  createReducer(stateReducer);
