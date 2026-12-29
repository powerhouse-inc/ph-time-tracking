/**
 * Version 1 of the Survey model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { surveyModel } from "./definition.js";
import { surveyDefinition } from "./modules/definition.js";
import { surveyPublishing } from "./modules/publishing.js";
import { surveyResponses } from "./modules/responses.js";

export const surveyV1 = surveyModel.version({
  modules: [surveyDefinition, surveyPublishing, surveyResponses],
});
