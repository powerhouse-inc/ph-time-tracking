/**
 * Version 1 of the Timesheet model. To add version 2, copy this
 * directory to `v2`, set `version: 2` in its `definition.ts`, and list the
 * new version in `../family.ts` and in `../upgrades/index.ts`.
 */
import { timesheetModel } from "./definition.js";
import { timesheetTracking } from "./modules/tracking.js";

export const timesheetV1 = timesheetModel.version({
  modules: [timesheetTracking],
});
