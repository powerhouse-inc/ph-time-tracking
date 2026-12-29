/**
 * The AccountTransactions document model. Each version is a named export, and
 * `AccountTransactions` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { accountTransactionsUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { accountTransactionsV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [accountTransactionsV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const AccountTransactionsV1 = family.at(1);

export const AccountTransactions = AccountTransactionsV1;

export const accountTransactionsUpgradeManifest = family.upgradeManifest;
