/**
 * The OperationalHubProfile document model. Each version is a named export, and
 * `OperationalHubProfile` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { operationalHubProfileUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { operationalHubProfileV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [operationalHubProfileV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const OperationalHubProfileV1 = family.at(1);

export const OperationalHubProfile = OperationalHubProfileV1;

export const operationalHubProfileUpgradeManifest = family.upgradeManifest;
