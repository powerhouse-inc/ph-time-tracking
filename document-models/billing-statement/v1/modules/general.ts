/**
 * The Billing Statement general operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  billingStatementModel,
  EditBillingStatementInput,
  EditContributorInput,
  EditStatusInput,
} from "../definition.js";

export const billingStatementGeneral = billingStatementModel.module("general", {
  operations: (scopes) => ({
    editBillingStatement: scopes.global({
      input: EditBillingStatementInput,
      reduce(state, _input, { action }) {
        state.dateIssued = action.input.dateIssued ?? state.dateIssued;
        state.dateDue = action.input.dateDue ?? state.dateDue;
        state.currency = action.input.currency ?? state.currency;
        state.notes = action.input.notes ?? state.notes;
      },
    }),
    editContributor: scopes.global({
      input: EditContributorInput,
      reduce(state, _input, { action }) {
        // `contributor` is a required PHID in the input schema (validated by the
        // generated reducer wrapper before this runs), so no fallback is needed.
        state.contributor = action.input.contributor;
      },
    }),
    editStatus: scopes.global({
      input: EditStatusInput,
      reduce(state, _input, { action }) {
        // `status` is a required enum, already validated by the generated reducer
        // wrapper's zod parse; the previous in-body re-validation was dead code
        // (and imported a schema from the package barrel, which resolved to
        // `undefined` via a circular import and broke this op at runtime).
        state.status = action.input.status;
      },
    }),
  }),
});
