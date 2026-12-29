/**
 * Version 1 of the ExpenseReport model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { expenseReportModel } from "./definition.js";
import { expenseReportWallet } from "./modules/wallet.js";

export const expenseReportV1 = expenseReportModel.version({
  modules: [expenseReportWallet],
});
