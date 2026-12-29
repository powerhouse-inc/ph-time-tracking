/**
 * The operation errors of version 1 of powerhouse-ops/content.
 * Each operation lists the errors it throws.
 */
import { ph } from "document-model";

export const AssetSourceRequiredError = ph.error("AssetSourceRequiredError", {
  code: "ASSET_SOURCE_REQUIRED",
  description:
    "An asset link must have either a url or an uploaded attachment.",
});

export const AssetLinkNotFoundError = ph.error("AssetLinkNotFoundError", {
  code: "ASSET_LINK_NOT_FOUND",
  description: "No asset link exists with the given id.",
});

export const EmptyOwnerError = ph.error("EmptyOwnerError", {
  code: "EMPTY_OWNER",
  description: "An owner name must be a non-empty string.",
});

export const InvalidStageTransitionError = ph.error(
  "InvalidStageTransitionError",
  {
    code: "INVALID_STAGE_TRANSITION",
    description:
      "The requested stage transition is not allowed by the stage machine.",
  },
);

export const OwnerRequiredError = ph.error("OwnerRequiredError", {
  code: "OWNER_REQUIRED",
  description: "An item must have an owner before leaving the IDEA stage.",
});

export const ItemNotActiveError = ph.error("ItemNotActiveError", {
  code: "ITEM_NOT_ACTIVE",
  description:
    "The operation requires the item to be active (not parked or killed).",
});

export const DispositionReasonRequiredError = ph.error(
  "DispositionReasonRequiredError",
  {
    code: "DISPOSITION_REASON_REQUIRED",
    description: "A reason is required to park or kill an item.",
  },
);

export const CannotResumeKilledError = ph.error("CannotResumeKilledError", {
  code: "CANNOT_RESUME_KILLED",
  description: "A killed item is terminal and cannot be resumed.",
});
