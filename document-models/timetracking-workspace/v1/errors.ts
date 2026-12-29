/**
 * The operation errors of version 1 of powerhouse/timetracking-workspace.
 * Each operation lists the errors it throws.
 */
import { ph } from "document-model";

export const DuplicateMemberError = ph.error("DuplicateMemberError", {
  code: "DUPLICATE_MEMBER",
  description: "A member with this id or address already exists.",
});

export const MemberNotFoundError = ph.error("MemberNotFoundError", {
  code: "MEMBER_NOT_FOUND",
  description: "No member with this id exists.",
});

export const LastAdminError = ph.error("LastAdminError", {
  code: "LAST_ADMIN",
  description: "The change would leave the space without an admin.",
});

export const DuplicateClientError = ph.error("DuplicateClientError", {
  code: "DUPLICATE_CLIENT",
  description: "A client with this id already exists.",
});

export const ClientNotFoundError = ph.error("ClientNotFoundError", {
  code: "CLIENT_NOT_FOUND",
  description: "No client with this id exists.",
});

export const DuplicateProjectError = ph.error("DuplicateProjectError", {
  code: "DUPLICATE_PROJECT",
  description: "A project with this id already exists.",
});

export const ProjectNotFoundError = ph.error("ProjectNotFoundError", {
  code: "PROJECT_NOT_FOUND",
  description: "No project with this id exists.",
});

export const UnknownCurrencyError = ph.error("UnknownCurrencyError", {
  code: "UNKNOWN_CURRENCY",
  description: "A currency is a code of three letters, such as USD.",
});
