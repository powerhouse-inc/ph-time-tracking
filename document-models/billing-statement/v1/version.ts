/**
 * Version 1 of the Billing Statement model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { billingStatementModel } from "./definition.js";
import { billingStatementGeneral } from "./modules/general.js";
import { billingStatementLineItems } from "./modules/line-items.js";
import { billingStatementTags } from "./modules/tags.js";

export const billingStatementV1 = billingStatementModel.version({
  modules: [
    billingStatementGeneral,
    billingStatementLineItems,
    billingStatementTags,
  ],
});
