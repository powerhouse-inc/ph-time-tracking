/**
 * Version 1 of the Timesheet document model: its metadata, its state types and
 * its operations' inputs. One document holds one person's hours.
 */
import { defineDocumentModel, ph } from "document-model";

export const TimeEntry = ph.object("TimeEntry", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String({ required: true }),
    projectId: ph.OID(),
    start: ph.DateTime({ required: true }),
    end: ph.DateTime({ required: true }),
    billable: ph.Boolean({ required: true }),
    tags: ph.list(ph.String({ required: true }), { required: true }),
  },
});

export const RunningEntry = ph.object("RunningEntry", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String({ required: true }),
    projectId: ph.OID(),
    start: ph.DateTime({ required: true }),
    billable: ph.Boolean({ required: true }),
    tags: ph.list(ph.String({ required: true }), { required: true }),
  },
});

export const TimesheetState = ph.object("TimesheetState", {
  fields: {
    ownerAddress: ph.String(),
    /** Where the person works, such as "Europe/Berlin": what a clock time means to them. */
    timeZone: ph.String(),
    entries: ph.list(ph.ref(TimeEntry, { required: true }), { required: true }),
    running: ph.ref(RunningEntry),
  },
});

export const SetOwnerInput = ph.input("SetOwnerInput", {
  fields: { ownerAddress: ph.String({ required: true }) },
});

export const SetTimeZoneInput = ph.input("SetTimeZoneInput", {
  fields: { timeZone: ph.String({ required: true }) },
});

export const StartTimerInput = ph.input("StartTimerInput", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String({ required: true }),
    projectId: ph.OID(),
    start: ph.DateTime({ required: true }),
    billable: ph.Boolean({ required: true }),
    tags: ph.list(ph.String({ required: true }), { required: true }),
  },
});

export const UpdateTimerInput = ph.input("UpdateTimerInput", {
  fields: {
    description: ph.String(),
    projectId: ph.OID(),
    start: ph.DateTime(),
    billable: ph.Boolean(),
    tags: ph.list(ph.String({ required: true })),
  },
});

export const StopTimerInput = ph.input("StopTimerInput", {
  fields: { end: ph.DateTime({ required: true }) },
});

export const DiscardTimerInput = ph.input("DiscardTimerInput", {
  fields: { _: ph.Boolean() },
});

export const AddEntryInput = ph.input("AddEntryInput", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String({ required: true }),
    projectId: ph.OID(),
    start: ph.DateTime({ required: true }),
    end: ph.DateTime({ required: true }),
    billable: ph.Boolean({ required: true }),
    tags: ph.list(ph.String({ required: true }), { required: true }),
  },
});

export const AddEntriesInput = ph.input("AddEntriesInput", {
  fields: {
    entries: ph.list(ph.ref(AddEntryInput, { required: true }), {
      required: true,
    }),
  },
});

export const DeleteEntriesInput = ph.input("DeleteEntriesInput", {
  fields: { ids: ph.list(ph.OID({ required: true }), { required: true }) },
});

export const UpdateEntryInput = ph.input("UpdateEntryInput", {
  fields: {
    id: ph.OID({ required: true }),
    description: ph.String(),
    projectId: ph.OID(),
    start: ph.DateTime(),
    end: ph.DateTime(),
    billable: ph.Boolean(),
    tags: ph.list(ph.String({ required: true })),
  },
});

export const DeleteEntryInput = ph.input("DeleteEntryInput", {
  fields: { id: ph.OID({ required: true }) },
});

export const timesheetModel = defineDocumentModel({
  id: "powerhouse/timesheet",
  name: "Timesheet",
  description: "A single member's time entries and live running timer.",
  extension: "phts",
  version: 1,
  author: { name: "Powerhouse", website: "https://www.powerhouse.inc/" },

  scopes: {
    global: {
      schema: TimesheetState,
      initialValue: {
        ownerAddress: null,
        timeZone: null,
        entries: [],
        running: null,
      },
    },
  },
});
