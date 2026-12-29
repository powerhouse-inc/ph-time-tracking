import {
  BarChart3,
  Briefcase,
  CalendarDays,
  Clock,
  Folder,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import { lazy, type ComponentType } from "react";

export interface Page {
  path: string;
  name: string;
  icon: LucideIcon;
  Component: ComponentType;
  /** Only for the people who run the space. */
  managerial?: boolean;
  /** Takes exactly the room there is and scrolls inside. */
  fills?: boolean;
}

const timer: Page = {
  path: "/",
  name: "Timer",
  icon: Clock,
  Component: lazy(() => import("./timer.js")),
};
const calendar: Page = {
  path: "/calendar",
  name: "Calendar",
  icon: CalendarDays,
  Component: lazy(() => import("./calendar.js")),
  fills: true,
};
const timesheet: Page = {
  path: "/timesheet",
  name: "Timesheet",
  icon: Clock,
  Component: lazy(() => import("./timesheet.js")),
};
const reports: Page = {
  path: "/reports",
  name: "Reports",
  icon: BarChart3,
  Component: lazy(() => import("./reports.js")),
};
const manage: Page[] = [
  {
    path: "/projects",
    name: "Projects",
    icon: Folder,
    Component: lazy(() => import("./projects.js")),
  },
  {
    path: "/clients",
    name: "Clients",
    icon: Briefcase,
    Component: lazy(() => import("./clients.js")),
    managerial: true,
  },
  {
    path: "/team",
    name: "Team",
    icon: Users,
    Component: lazy(() => import("./team.js")),
    managerial: true,
  },
  {
    path: "/settings",
    name: "Settings",
    icon: Settings,
    Component: lazy(() => import("./settings.js")),
    managerial: true,
  },
];

/** A person's own time in three ways: a list, a calendar and a week's grid. */
export const TIME_VIEWS = [timer, calendar, timesheet];

export const MENU: { heading: string; pages: Page[] }[] = [
  { heading: "Track", pages: [timer] },
  { heading: "Analyze", pages: [reports] },
  { heading: "Manage", pages: manage },
];

/** What a phone's bottom bar holds; the rest is in the menu. */
export const TABS = [timer, calendar, reports];

const PAGES = [...TIME_VIEWS, reports, ...manage];

export const pageAt = (path: string): Page | undefined =>
  PAGES.find((page) => page.path === path);
