/** The pages there are, without what is on them: the menu and the pages themselves read this. */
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
  Upload,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Rights } from "../lib/roles.js";

export type PagePath =
  | "/"
  | "/calendar"
  | "/timesheet"
  | "/dashboard"
  | "/reports"
  | "/projects"
  | "/clients"
  | "/tags"
  | "/team"
  | "/integrations"
  | "/import"
  | "/settings";

export interface Page {
  path: PagePath;
  name: string;
  icon: LucideIcon;
  /** The right someone needs to open it; everybody may without one. */
  needs?: keyof Rights;
  /** Takes exactly the room there is and scrolls inside. */
  fills?: boolean;
}

const timer: Page = {
  path: "/",
  name: "Timer",
  icon: Clock,
};
const calendar: Page = {
  path: "/calendar",
  name: "Calendar",
  icon: CalendarDays,
  fills: true,
};
const timesheet: Page = {
  path: "/timesheet",
  name: "Timesheet",
  icon: Clock,
};
const reports: Page = {
  path: "/reports",
  name: "Reports",
  icon: BarChart3,
};
const dashboard: Page = {
  path: "/dashboard",
  name: "Dashboard",
  icon: LayoutDashboard,
  needs: "manages",
};
const manage: Page[] = [
  {
    path: "/projects",
    name: "Projects",
    icon: Folder,
  },
  {
    path: "/clients",
    name: "Clients",
    icon: Briefcase,
    needs: "manages",
  },
  {
    path: "/tags",
    name: "Tags",
    icon: Tag,
  },
  {
    path: "/team",
    name: "Team",
    icon: Users,
    needs: "controls",
  },
  {
    path: "/integrations",
    name: "Integrations",
    icon: Plug,
    needs: "controls",
  },
  {
    path: "/settings",
    name: "Settings",
    icon: Settings,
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

const PAGES: Page[] = [
  ...TIME_VIEWS,
  dashboard,
  reports,
  ...manage,
  {
    path: "/import",
    name: "Import from Toggl",
    icon: Upload,
    needs: "controls",
  },
];

/** The page a path opens; what follows its name, as in `/reports/0x…`, is for the page. */
export const pageAt = (path: string): Page | undefined =>
  PAGES.find((page) => page.path === `/${path.split("/")[1] ?? ""}`);

export const mayOpen = ({ needs }: Page, rights: Rights): boolean =>
  !needs || rights[needs];
