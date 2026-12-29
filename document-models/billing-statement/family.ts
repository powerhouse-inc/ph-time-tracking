/**
 * The Billing Statement document model. Each version is a named export, and
 * `BillingStatement` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { billingStatementUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { billingStatementV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [billingStatementV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const BillingStatementV1 = family.at(1);

export const BillingStatement = BillingStatementV1;

export const billingStatementUpgradeManifest = family.upgradeManifest;
