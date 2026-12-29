/**
 * The Survey document model. Each version is a named export, and
 * `Survey` is the latest one.
 */
import { defineDocumentModelFamily, materialize } from "document-model";
import { surveyUpgradeManifest as declaredUpgradeManifest } from "./upgrades/index.js";
import { surveyV1 } from "./v1/version.js";

const family = materialize(
  defineDocumentModelFamily({
    versions: [surveyV1],
    upgradeManifest: declaredUpgradeManifest,
  }),
);

export const SurveyV1 = family.at(1);

export const Survey = SurveyV1;

export const surveyUpgradeManifest = family.upgradeManifest;
