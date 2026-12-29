/**
 * The Lead Funnel funnel operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import { leadFunnelModel, SetFunnelNameInput } from "../definition.js";

export const leadFunnelFunnel = leadFunnelModel.module("funnel", {
  description: "Board-level operations",
  operations: (scopes) => ({
    setFunnelName: scopes.global({
      description: "Rename the funnel board",
      input: SetFunnelNameInput,
      reduce(state, _input, { action }) {
        state.name = action.input.name;
      },
    }),
  }),
});
