/**
 * The Lead Funnel activities operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddActivityInput,
  DeleteActivityInput,
  leadFunnelModel,
} from "../definition.js";
import {
  ActivityNotFoundError,
  DuplicateActivityIdError,
  LeadNotFoundError,
} from "../errors.js";

export const leadFunnelActivities = leadFunnelModel.module("activities", {
  description: "Per-lead activity timeline",
  operations: (scopes) => ({
    addActivity: scopes.global({
      description: "Log an activity (call/email/meeting/note) on a lead",
      input: AddActivityInput,
      errors: [LeadNotFoundError, DuplicateActivityIdError],
      reduce(state, _input, { action }) {
        const lead = state.leads.find((l) => l.id === action.input.leadId);
        if (!lead) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.leadId} not found`,
          );
        }
        if (lead.activities.some((a) => a.id === action.input.id)) {
          throw new DuplicateActivityIdError(
            `Activity with id ${action.input.id} already exists`,
          );
        }
        lead.activities.push({
          id: action.input.id,
          type: action.input.type,
          note: action.input.note || null,
          timestamp: action.input.timestamp,
        });
        lead.updatedAt = action.input.timestamp;
      },
    }),
    deleteActivity: scopes.global({
      description: "Remove an activity from a lead",
      input: DeleteActivityInput,
      errors: [LeadNotFoundError, ActivityNotFoundError],
      reduce(state, _input, { action }) {
        const lead = state.leads.find((l) => l.id === action.input.leadId);
        if (!lead) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.leadId} not found`,
          );
        }
        const index = lead.activities.findIndex(
          (a) => a.id === action.input.id,
        );
        if (index === -1) {
          throw new ActivityNotFoundError(
            `Activity with id ${action.input.id} not found`,
          );
        }
        lead.activities.splice(index, 1);
        lead.updatedAt = action.input.timestamp;
      },
    }),
  }),
});
