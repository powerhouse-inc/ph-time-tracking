/**
 * The Lead Funnel tags operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import { AddTagInput, leadFunnelModel, RemoveTagInput } from "../definition.js";
import {
  DuplicateTagError,
  LeadNotFoundError,
  TagNotFoundError,
} from "../errors.js";

export const leadFunnelTags = leadFunnelModel.module("tags", {
  description: "Per-lead tags",
  operations: (scopes) => ({
    addTag: scopes.global({
      description: "Attach a tag to a lead",
      input: AddTagInput,
      errors: [LeadNotFoundError, DuplicateTagError],
      reduce(state, _input, { action }) {
        const lead = state.leads.find((l) => l.id === action.input.leadId);
        if (!lead) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.leadId} not found`,
          );
        }
        if (lead.tags.includes(action.input.tag)) {
          throw new DuplicateTagError(
            `Tag ${action.input.tag} already exists on this lead`,
          );
        }
        lead.tags.push(action.input.tag);
      },
    }),
    removeTag: scopes.global({
      description: "Remove a tag from a lead",
      input: RemoveTagInput,
      errors: [LeadNotFoundError, TagNotFoundError],
      reduce(state, _input, { action }) {
        const lead = state.leads.find((l) => l.id === action.input.leadId);
        if (!lead) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.leadId} not found`,
          );
        }
        const index = lead.tags.indexOf(action.input.tag);
        if (index === -1) {
          throw new TagNotFoundError(
            `Tag ${action.input.tag} not found on this lead`,
          );
        }
        lead.tags.splice(index, 1);
      },
    }),
  }),
});
