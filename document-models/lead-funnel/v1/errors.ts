/**
 * The operation errors of version 1 of crm/lead-funnel.
 * Each operation lists the errors it throws.
 */
import { ph } from "document-model";

export const DuplicateLeadIdError = ph.error("DuplicateLeadIdError", {
  code: "DUPLICATE_LEAD_ID",
  description: "A lead with the given id already exists in the funnel",
});

export const LeadNotFoundError = ph.error("LeadNotFoundError", {
  code: "LEAD_NOT_FOUND",
  description: "No lead with the given id exists in the funnel",
});

export const DuplicateActivityIdError = ph.error("DuplicateActivityIdError", {
  code: "DUPLICATE_ACTIVITY_ID",
  description: "An activity with the given id already exists on this lead",
});

export const ActivityNotFoundError = ph.error("ActivityNotFoundError", {
  code: "ACTIVITY_NOT_FOUND",
  description: "No activity with the given id exists on this lead",
});

export const DuplicateTagError = ph.error("DuplicateTagError", {
  code: "DUPLICATE_TAG",
  description: "The tag already exists on this lead",
});

export const TagNotFoundError = ph.error("TagNotFoundError", {
  code: "TAG_NOT_FOUND",
  description: "The tag does not exist on this lead",
});
