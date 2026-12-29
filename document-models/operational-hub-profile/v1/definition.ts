/**
 * Version 1 of the OperationalHubProfile document model: its metadata, its state
 * types and its operations' inputs. Migrated from the stored specification by
 * ph migrate; with the modules, this file is now the model's source of truth.
 */
import { defineDocumentModel, ph } from "document-model";

export const OperationalHubProfileState = ph.object(
  "OperationalHubProfileState",
  {
    fields: {
      name: ph.String({ required: true }),
      operatorTeam: ph.PHID(),
      subteams: ph.list(ph.PHID({ required: true }), { required: true }),
    },
  },
);

export const SetOperationalHubNameInput = ph.input(
  "SetOperationalHubNameInput",
  { fields: { name: ph.String({ required: true }) } },
);

export const SetOperatorTeamInput = ph.input("SetOperatorTeamInput", {
  fields: { operatorTeam: ph.PHID() },
});

export const AddSubteamInput = ph.input("AddSubteamInput", {
  fields: { subteam: ph.PHID({ required: true }) },
});

export const RemoveSubteamInput = ph.input("RemoveSubteamInput", {
  fields: { subteam: ph.PHID({ required: true }) },
});

export const operationalHubProfileModel = defineDocumentModel({
  id: "powerhouse/operational-hub-profile",
  name: "OperationalHubProfile",
  description:
    "Profile document for Operational Hubs that manages operator team assignment and subteam relationships",
  extension: "ohp",
  version: 1,
  author: { name: "Powerhouse", website: "https://www.powerhouse.inc/" },

  scopes: {
    global: {
      schema: OperationalHubProfileState,
      initialValue: {
        name: "",
        operatorTeam: null,
        subteams: [],
      },
    },
  },
});
