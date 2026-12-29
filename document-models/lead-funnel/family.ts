/**
 * The Lead Funnel document model. Each version is a named export, and
 * `LeadFunnel` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { leadFunnelUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { leadFunnelV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [leadFunnelV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const LeadFunnelV1 = family.at(1);

export const LeadFunnel = LeadFunnelV1;

export const leadFunnelUpgradeManifest = family.upgradeManifest;
