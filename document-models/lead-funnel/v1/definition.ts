/**
 * Version 1 of the Lead Funnel document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const LeadSource = ph.enum("LeadSource", {
  values: ["WEBSITE", "REFERRAL", "COLD_OUTREACH", "EVENT", "SOCIAL", "OTHER"],
});

export const LeadStage = ph.enum("LeadStage", {
  values: [
    "NEW",
    "CONTACTED",
    "QUALIFIED",
    "PROPOSAL",
    "NEGOTIATION",
    "WON",
    "LOST",
  ],
});

export const LeadPriority = ph.enum("LeadPriority", {
  values: ["LOW", "MEDIUM", "HIGH"],
});

export const ActivityType = ph.enum("ActivityType", {
  values: ["CALL", "EMAIL", "MEETING", "NOTE"],
});

export const Activity = ph.object("Activity", {
  fields: {
    id: ph.OID({ required: true }),
    type: ph.ref(ActivityType, { required: true }),
    note: ph.String(),
    timestamp: ph.DateTime({ required: true }),
  },
});

export const Lead = ph.object("Lead", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String({ required: true }),
    company: ph.String(),
    clientId: ph.OID(),
    email: ph.EmailAddress(),
    phone: ph.String(),
    source: ph.ref(LeadSource, { required: true }),
    stage: ph.ref(LeadStage, { required: true }),
    priority: ph.ref(LeadPriority, { required: true }),
    estimatedValue: ph.Money(),
    owner: ph.String(),
    score: ph.Int({ required: true }),
    tags: ph.list(ph.String({ required: true }), { required: true }),
    notes: ph.String(),
    activities: ph.list(ph.ref(Activity, { required: true }), {
      required: true,
    }),
    createdAt: ph.DateTime({ required: true }),
    updatedAt: ph.DateTime({ required: true }),
  },
});

export const LeadFunnelState = ph.object("LeadFunnelState", {
  fields: {
    name: ph.String({ required: true }),
    leads: ph.list(ph.ref(Lead, { required: true }), { required: true }),
  },
});

export const SetFunnelNameInput = ph.input("SetFunnelNameInput", {
  fields: { name: ph.String({ required: true }) },
});

export const AddLeadInput = ph.input("AddLeadInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String({ required: true }),
    company: ph.String(),
    clientId: ph.OID(),
    email: ph.EmailAddress(),
    phone: ph.String(),
    source: ph.ref(LeadSource),
    priority: ph.ref(LeadPriority),
    estimatedValue: ph.Money(),
    owner: ph.String(),
    score: ph.Int(),
    tags: ph.list(ph.String({ required: true })),
    notes: ph.String(),
    createdAt: ph.DateTime({ required: true }),
  },
});

export const UpdateLeadInput = ph.input("UpdateLeadInput", {
  fields: {
    id: ph.OID({ required: true }),
    name: ph.String(),
    company: ph.String(),
    clientId: ph.OID(),
    email: ph.EmailAddress(),
    phone: ph.String(),
    source: ph.ref(LeadSource),
    priority: ph.ref(LeadPriority),
    estimatedValue: ph.Money(),
    owner: ph.String(),
    score: ph.Int(),
    notes: ph.String(),
    updatedAt: ph.DateTime({ required: true }),
  },
});

export const MoveLeadInput = ph.input("MoveLeadInput", {
  fields: {
    id: ph.OID({ required: true }),
    stage: ph.ref(LeadStage, { required: true }),
    updatedAt: ph.DateTime({ required: true }),
  },
});

export const ReorderLeadInput = ph.input("ReorderLeadInput", {
  fields: {
    id: ph.OID({ required: true }),
    targetIndex: ph.Int({ required: true }),
  },
});

export const DeleteLeadInput = ph.input("DeleteLeadInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const AddActivityInput = ph.input("AddActivityInput", {
  fields: {
    leadId: ph.OID({ required: true }),
    id: ph.OID({ required: true }),
    type: ph.ref(ActivityType, { required: true }),
    note: ph.String(),
    timestamp: ph.DateTime({ required: true }),
  },
});

export const DeleteActivityInput = ph.input("DeleteActivityInput", {
  fields: {
    leadId: ph.OID({ required: true }),
    id: ph.OID({ required: true }),
    timestamp: ph.DateTime({ required: true }),
  },
});

export const AddTagInput = ph.input("AddTagInput", {
  fields: {
    leadId: ph.OID({ required: true }),
    tag: ph.String({ required: true }),
  },
});

export const RemoveTagInput = ph.input("RemoveTagInput", {
  fields: {
    leadId: ph.OID({ required: true }),
    tag: ph.String({ required: true }),
  },
});

export const leadFunnelModel = defineDocumentModel({
  id: "crm/lead-funnel",
  name: "Lead Funnel",
  description:
    "A Salesforce-style sales lead funnel managed as a kanban board. Leads move through fixed pipeline stages, carry CRM fields, activities, tags and a score.",
  extension: "lfnl",
  version: 1,
  author: { name: "Powerhouse", website: "https://www.powerhouse.inc/" },

  scopes: {
    global: {
      schema: LeadFunnelState,
      initialValue: {
        name: "Lead Funnel",
        leads: [],
      },
    },
  },
});
