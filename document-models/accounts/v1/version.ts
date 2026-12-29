/**
 * Version 1 of the Accounts model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { accountsModel } from "./definition.js";
import { accountsAccounts } from "./modules/accounts.js";

export const accountsV1 = accountsModel.version({
  modules: [accountsAccounts],
});
