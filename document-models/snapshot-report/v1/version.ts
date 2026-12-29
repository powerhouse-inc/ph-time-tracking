/**
 * Version 1 of the Snapshot Report model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { snapshotReportModel } from "./definition.js";
import { snapshotReportConfiguration } from "./modules/configuration.js";
import { snapshotReportAccounts } from "./modules/accounts.js";
import { snapshotReportBalances } from "./modules/balances.js";
import { snapshotReportTransactions } from "./modules/transactions.js";

export const snapshotReportV1 = snapshotReportModel.version({
  modules: [
    snapshotReportConfiguration,
    snapshotReportAccounts,
    snapshotReportBalances,
    snapshotReportTransactions,
  ],
});
