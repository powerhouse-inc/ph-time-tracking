/**
 * Version 1 of the OperationalHubProfile model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { operationalHubProfileModel } from "./definition.js";
import { operationalHubProfileConfiguration } from "./modules/configuration.js";

export const operationalHubProfileV1 = operationalHubProfileModel.version({
  modules: [operationalHubProfileConfiguration],
});
