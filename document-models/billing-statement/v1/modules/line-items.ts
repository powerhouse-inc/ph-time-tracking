/**
 * The Billing Statement line_items operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddLineItemInput,
  billingStatementModel,
  DeleteLineItemInput,
  EditLineItemInput,
} from "../definition.js";
import type { BillingStatementState } from "../schema.js";

export const billingStatementLineItems = billingStatementModel.module(
  "line_items",
  {
    operations: (scopes) => ({
      addLineItem: scopes.global({
        description:
          "BillingStatementState.totalCash / .totalPowt will be a sum of the line item values.",
        input: AddLineItemInput,
        reduce(state, _input, { action }) {
          const newLineItem = {
            ...action.input,
            lineItemTag: [],
          };

          // Check for duplicate ID
          if (state.lineItems.find((x) => x.id === newLineItem.id)) {
            throw new Error("Duplicate line item ID");
          }

          state.lineItems.push(newLineItem);
          updateTotals(state);
        },
      }),
      editLineItem: scopes.global({
        description:
          "BillingStatementState.totalCash / .totalPowt will be a sum of the line item values.",
        input: EditLineItemInput,
        reduce(state, _input, { action }) {
          const stateItem = state.lineItems.find(
            (x) => x.id === action.input.id,
          );
          if (!stateItem) throw new Error("Item matching input.id not found");

          const sanitizedInput = Object.fromEntries(
            Object.entries(action.input).filter(([, value]) => value !== null),
          );

          const nextItem = {
            ...stateItem,
            ...sanitizedInput,
          };

          Object.assign(stateItem, nextItem);
          updateTotals(state);
        },
      }),
      deleteLineItem: scopes.global({
        input: DeleteLineItemInput,
        reduce(state, _input, { action }) {
          state.lineItems = state.lineItems.filter(
            (x) => x.id !== action.input.id,
          );
          updateTotals(state);
        },
      }),
    }),
  },
);

const updateTotals = (state: BillingStatementState) => {
  state.totalCash = state.lineItems.reduce((total, lineItem) => {
    return total + lineItem.quantity * lineItem.unitPriceCash;
  }, 0.0);

  state.totalPowt = state.lineItems.reduce((total, lineItem) => {
    return total + lineItem.quantity * lineItem.unitPricePwt;
  }, 0.0);
};
