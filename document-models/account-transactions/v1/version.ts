/**
 * Version 1 of the AccountTransactions model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { accountTransactionsModel } from "./definition.js";
import { accountTransactionsAccount } from "./modules/account.js";
import { accountTransactionsTransactions } from "./modules/transactions.js";
import { accountTransactionsBudgets } from "./modules/budgets.js";

export const accountTransactionsV1 = accountTransactionsModel.version({
  modules: [
    accountTransactionsAccount,
    accountTransactionsTransactions,
    accountTransactionsBudgets,
  ],
});
