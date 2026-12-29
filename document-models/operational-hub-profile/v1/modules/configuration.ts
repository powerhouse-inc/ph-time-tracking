/**
 * The OperationalHubProfile configuration operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddSubteamInput,
  operationalHubProfileModel,
  RemoveSubteamInput,
  SetOperationalHubNameInput,
  SetOperatorTeamInput,
} from "../definition.js";

export const operationalHubProfileConfiguration =
  operationalHubProfileModel.module("configuration", {
    description: "Operations for configuring the operational hub profile",
    operations: (scopes) => ({
      setOperationalHubName: scopes.global({
        description: "Set the name of the operational hub",
        input: SetOperationalHubNameInput,
        reduce(state, _input, { action }) {
          state.name = action.input.name;
        },
      }),
      setOperatorTeam: scopes.global({
        description: "Set the operator team PHID for this operational hub",
        input: SetOperatorTeamInput,
        reduce(state, _input, { action }) {
          state.operatorTeam = action.input.operatorTeam || null;
        },
      }),
      addSubteam: scopes.global({
        description: "Add a subteam (builder profile) to the operational hub",
        input: AddSubteamInput,
        reduce(state, _input, { action }) {
          if (!state.subteams.includes(action.input.subteam)) {
            state.subteams.push(action.input.subteam);
          }
        },
      }),
      removeSubteam: scopes.global({
        description: "Remove a subteam from the operational hub",
        input: RemoveSubteamInput,
        reduce(state, _input, { action }) {
          const index = state.subteams.indexOf(action.input.subteam);
          if (index !== -1) {
            state.subteams.splice(index, 1);
          }
        },
      }),
    }),
  });
