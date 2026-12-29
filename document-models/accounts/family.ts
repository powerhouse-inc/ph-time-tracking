/**
 * The Accounts document model. Each version is a named export, and
 * `Accounts` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { accountsUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { accountsV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [accountsV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const AccountsV1 = family.at(1);

export const Accounts = AccountsV1;

export const accountsUpgradeManifest = family.upgradeManifest;
