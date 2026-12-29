/**
 * The Lead Funnel leads operations of version 1: their errors and reducers.
 * Migrated from the reducers of the legacy document model by ph migrate.
 */
import {
  AddLeadInput,
  DeleteLeadInput,
  leadFunnelModel,
  MoveLeadInput,
  ReorderLeadInput,
  UpdateLeadInput,
} from "../definition.js";
import { DuplicateLeadIdError, LeadNotFoundError } from "../errors.js";

export const leadFunnelLeads = leadFunnelModel.module("leads", {
  description:
    "Lead card lifecycle: create, edit, move between stages, reorder, delete",
  operations: (scopes) => ({
    addLead: scopes.global({
      description: "Add a new lead to the funnel in the NEW stage",
      input: AddLeadInput,
      errors: [DuplicateLeadIdError],
      reduce(state, _input, { action }) {
        if (state.leads.some((l) => l.id === action.input.id)) {
          throw new DuplicateLeadIdError(
            `Lead with id ${action.input.id} already exists`,
          );
        }
        state.leads.push({
          id: action.input.id,
          name: action.input.name,
          company: action.input.company || null,
          clientId: action.input.clientId || null,
          email: action.input.email || null,
          phone: action.input.phone || null,
          source: action.input.source || "OTHER",
          stage: "NEW",
          priority: action.input.priority || "MEDIUM",
          estimatedValue: action.input.estimatedValue ?? null,
          owner: action.input.owner || null,
          score: action.input.score ?? 0,
          tags: action.input.tags || [],
          notes: action.input.notes || null,
          activities: [],
          createdAt: action.input.createdAt,
          updatedAt: action.input.createdAt,
        });
      },
    }),
    updateLead: scopes.global({
      description: "Update editable fields of a lead",
      input: UpdateLeadInput,
      errors: [LeadNotFoundError],
      reduce(state, _input, { action }) {
        const lead = state.leads.find((l) => l.id === action.input.id);
        if (!lead) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.id} not found`,
          );
        }
        if (action.input.name) lead.name = action.input.name;
        // A detail given as null is taken away; one left out stays.
        if (action.input.company !== undefined)
          lead.company = action.input.company || null;
        if (action.input.clientId !== undefined)
          lead.clientId = action.input.clientId || null;
        if (action.input.email !== undefined)
          lead.email = action.input.email || null;
        if (action.input.phone !== undefined)
          lead.phone = action.input.phone || null;
        if (action.input.source) lead.source = action.input.source;
        if (action.input.priority) lead.priority = action.input.priority;
        if (action.input.estimatedValue !== undefined)
          lead.estimatedValue = action.input.estimatedValue;
        if (action.input.owner !== undefined)
          lead.owner = action.input.owner || null;
        if (action.input.score !== undefined && action.input.score !== null)
          lead.score = action.input.score;
        if (action.input.notes !== undefined)
          lead.notes = action.input.notes || null;
        lead.updatedAt = action.input.updatedAt;
      },
    }),
    moveLead: scopes.global({
      description:
        "Move a lead to a different pipeline stage (the core kanban drag)",
      input: MoveLeadInput,
      errors: [LeadNotFoundError],
      reduce(state, _input, { action }) {
        const lead = state.leads.find((l) => l.id === action.input.id);
        if (!lead) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.id} not found`,
          );
        }
        lead.stage = action.input.stage;
        lead.updatedAt = action.input.updatedAt;
      },
    }),
    reorderLead: scopes.global({
      description: "Reorder a lead within the board array",
      input: ReorderLeadInput,
      errors: [LeadNotFoundError],
      reduce(state, _input, { action }) {
        const currentIndex = state.leads.findIndex(
          (l) => l.id === action.input.id,
        );
        if (currentIndex === -1) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.id} not found`,
          );
        }
        const [lead] = state.leads.splice(currentIndex, 1);
        const target = Math.max(
          0,
          Math.min(action.input.targetIndex, state.leads.length),
        );
        state.leads.splice(target, 0, lead);
      },
    }),
    deleteLead: scopes.global({
      description: "Remove a lead from the funnel",
      input: DeleteLeadInput,
      errors: [LeadNotFoundError],
      reduce(state, _input, { action }) {
        const index = state.leads.findIndex((l) => l.id === action.input.id);
        if (index === -1) {
          throw new LeadNotFoundError(
            `Lead with id ${action.input.id} not found`,
          );
        }
        state.leads.splice(index, 1);
      },
    }),
  }),
});
