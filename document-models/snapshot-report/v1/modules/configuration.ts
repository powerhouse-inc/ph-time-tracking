/**
 * The Snapshot Report configuration operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddOwnerIdInput,
  RemoveOwnerIdInput,
  SetAccountsDocumentInput,
  SetPeriodEndInput,
  SetPeriodInput,
  SetPeriodStartInput,
  SetReportConfigInput,
  snapshotReportModel,
} from "../definition.js";

export const snapshotReportConfiguration = snapshotReportModel.module(
  "configuration",
  {
    description: "Operations for configuring the snapshot report",
    operations: (scopes) => ({
      setReportConfig: scopes.global({
        description:
          "Set the report configuration including name, period, and accounts document reference",
        input: SetReportConfigInput,
        reduce(state, _input, { action }) {
          if (
            action.input.reportName !== undefined &&
            action.input.reportName !== null
          ) {
            state.reportName = action.input.reportName;
          }
          if (
            action.input.startDate !== undefined &&
            action.input.startDate !== null
          ) {
            state.startDate = action.input.startDate;
          }
          if (
            action.input.endDate !== undefined &&
            action.input.endDate !== null
          ) {
            state.endDate = action.input.endDate;
          }
          if (
            action.input.accountsDocumentId !== undefined &&
            action.input.accountsDocumentId !== null
          ) {
            state.accountsDocumentId = action.input.accountsDocumentId;
          }
        },
      }),
      setAccountsDocument: scopes.global({
        description: "Link the snapshot report to an Accounts document",
        input: SetAccountsDocumentInput,
        reduce(state, _input, { action }) {
          state.accountsDocumentId = action.input.accountsDocumentId;
        },
      }),
      setPeriod: scopes.global({
        description: "Set the accounting period for the snapshot report",
        input: SetPeriodInput,
        reduce(state, _input, { action }) {
          state.startDate = action.input.startDate;
          state.endDate = action.input.endDate;
        },
      }),
      addOwnerId: scopes.global({
        description: "Add an owner ID (builder team) to the snapshot report",
        input: AddOwnerIdInput,
        reduce(state, _input, { action }) {
          if (!state.ownerIds.includes(action.input.ownerId)) {
            state.ownerIds.push(action.input.ownerId);
          }
        },
      }),
      setPeriodStart: scopes.global({
        input: SetPeriodStartInput,
        reduce(state, _input, { action }) {
          state.reportPeriodStart = action.input.periodStart;
        },
      }),
      setPeriodEnd: scopes.global({
        input: SetPeriodEndInput,
        reduce(state, _input, { action }) {
          state.reportPeriodEnd = action.input.periodEnd;
        },
      }),
      removeOwnerId: scopes.global({
        description: "Remove an owner ID from the snapshot report",
        input: RemoveOwnerIdInput,
        reduce(state, _input, { action }) {
          const index = state.ownerIds.indexOf(action.input.ownerId);
          if (index !== -1) {
            state.ownerIds.splice(index, 1);
          }
        },
      }),
    }),
  },
);
