/**
 * Version 1 of the Content model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { contentModel } from "./definition.js";
import { contentDefinition } from "./modules/definition.js";
import { contentLifecycle } from "./modules/lifecycle.js";

export const contentV1 = contentModel.version({
  modules: [contentDefinition, contentLifecycle],
});
