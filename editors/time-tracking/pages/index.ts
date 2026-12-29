import {
  BarChart3,
  Briefcase,
  CalendarDays,
  Clock,
  Folder,
  LayoutDashboard,
  Plug,
  Settings,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { ComponentType } from "react";
import type { Rights } from "../lib/roles.js";
import CalendarPage from "./calendar.js";
import ClientsPage from "./clients.js";
import DashboardPage from "./dashboard.js";
import IntegrationsPage from "./integrations.js";
import ProjectsPage from "./projects.js";
import ReportsPage from "./reports.js";
import SettingsPage from "./settings.js";
import TagsPage from "./tags.js";
import TeamPage from "./team.js";
import TimerPage from "./timer.js";
import TimesheetPage from "./timesheet.js";

export interface Page {
  path: string;
  name: string;
  icon: LucideIcon;
  Component: ComponentType;
  /** The right someone needs to open it; everybody may without one. */
  needs?: keyof Rights;
  /** Takes exactly the room there is and scrolls inside. */
  fills?: boolean;
}

const timer: Page = {
  path: "/",
  name: "Timer",
  icon: Clock,
  Component: TimerPage,
};
const calendar: Page = {
  path: "/calendar",
  name: "Calendar",
  icon: CalendarDays,
  Component: CalendarPage,
  fills: true,
};
const timesheet: Page = {
  path: "/timesheet",
  name: "Timesheet",
  icon: Clock,
  Component: TimesheetPage,
};
const reports: Page = {
  path: "/reports",
  name: "Reports",
  icon: BarChart3,
  Component: ReportsPage,
};
const dashboard: Page = {
  path: "/dashboard",
  name: "Dashboard",
  icon: LayoutDashboard,
  Component: DashboardPage,
  needs: "manages",
};
const manage: Page[] = [
  {
    path: "/projects",
    name: "Projects",
    icon: Folder,
    Component: ProjectsPage,
  },
  {
    path: "/clients",
    name: "Clients",
    icon: Briefcase,
    Component: ClientsPage,
    needs: "manages",
  },
  {
    path: "/tags",
    name: "Tags",
    icon: Tag,
    Component: TagsPage,
  },
  {
    path: "/team",
    name: "Team",
    icon: Users,
    Component: TeamPage,
    needs: "controls",
  },
  {
    path: "/integrations",
    name: "Integrations",
    icon: Plug,
    Component: IntegrationsPage,
    needs: "controls",
  },
  {
    path: "/settings",
    name: "Settings",
    icon: Settings,
    Component: SettingsPage,
    needs: "controls",
  },
];

/** A person's own time in three ways: a list, a calendar and a week's grid. */
export const TIME_VIEWS = [timer, calendar, timesheet];

export const MENU: { heading: string; pages: Page[] }[] = [
  { heading: "Track", pages: [timer] },
  { heading: "Analyze", pages: [dashboard, reports] },
  { heading: "Manage", pages: manage },
];

/** What a phone's bottom bar holds; the rest is in the menu. */
export const TABS = [timer, calendar, reports];

const PAGES = [...TIME_VIEWS, dashboard, reports, ...manage];

/** The page a path opens; what follows its name, as in `/reports/0x…`, is for the page. */
export const pageAt = (path: string): Page | undefined =>
  PAGES.find((page) => page.path === `/${path.split("/")[1] ?? ""}`);

export const mayOpen = ({ needs }: Page, rights: Rights): boolean =>
  !needs || rights[needs];
