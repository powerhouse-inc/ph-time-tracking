/** What is on each page. */
import type { ComponentType } from "react";
import CalendarPage from "./calendar.js";
import ClientsPage from "./clients.js";
import DashboardPage from "./dashboard.js";
import ImportPage from "./import.js";
import IntegrationsPage from "./integrations.js";
import type { PagePath } from "./list.js";
import ProjectsPage from "./projects.js";
import ReportsPage from "./reports.js";
import SettingsPage from "./settings.js";
import TagsPage from "./tags.js";
import TeamPage from "./team.js";
import TimerPage from "./timer.js";
import TimesheetPage from "./timesheet.js";

export const PAGE_CONTENTS: Record<PagePath, ComponentType> = {
  "/": TimerPage,
  "/calendar": CalendarPage,
  "/timesheet": TimesheetPage,
  "/dashboard": DashboardPage,
  "/reports": ReportsPage,
  "/projects": ProjectsPage,
  "/clients": ClientsPage,
  "/tags": TagsPage,
  "/team": TeamPage,
  "/integrations": IntegrationsPage,
  "/import": ImportPage,
  "/settings": SettingsPage,
};
