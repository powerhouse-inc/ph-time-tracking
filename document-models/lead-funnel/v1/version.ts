/**
 * Version 1 of the Lead Funnel model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { leadFunnelModel } from "./definition.js";
import { leadFunnelFunnel } from "./modules/funnel.js";
import { leadFunnelLeads } from "./modules/leads.js";
import { leadFunnelActivities } from "./modules/activities.js";
import { leadFunnelTags } from "./modules/tags.js";

export const leadFunnelV1 = leadFunnelModel.version({
  modules: [
    leadFunnelFunnel,
    leadFunnelLeads,
    leadFunnelActivities,
    leadFunnelTags,
  ],
});
