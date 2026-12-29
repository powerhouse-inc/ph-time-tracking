import {
  CalendarDays,
  ChartColumn,
  ClipboardList,
  FilePen,
  FileText,
  Folder,
  Gauge,
  Handshake,
  House,
  Landmark,
  ListTodo,
  Megaphone,
  Receipt,
  Timer,
  TrendingUp,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { lazy, type ComponentType } from "react";
import type { Role } from "./types.js";

export interface Page {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Shown to those who run the space: its admins, managers and billing people. */
  managerial?: boolean;
  /** Uses the whole width instead of a readable column. */
  wide?: boolean;
  Component: ComponentType;
}

/** The app's pages, by group, in the order the sidebar shows them. */
export const GROUPS: { heading: string; pages: Page[] }[] = [
  {
    heading: "Overview",
    pages: [
      {
        path: "/",
        label: "Dashboard",
        icon: House,
        Component: lazy(() => import("../pages/dashboard.js")),
      },
      {
        path: "/my-work",
        label: "My work",
        icon: ListTodo,
        Component: lazy(() => import("../pages/my-work.js")),
      },
    ],
  },
  {
    heading: "Time",
    pages: [
      {
        path: "/timer",
        label: "Timer",
        icon: Timer,
        Component: lazy(() => import("../pages/timer.js")),
      },
      {
        path: "/calendar",
        label: "Calendar",
        icon: CalendarDays,
        wide: true,
        Component: lazy(() => import("../pages/calendar.js")),
      },
      {
        path: "/reports",
        label: "Reports",
        icon: ChartColumn,
        Component: lazy(() => import("../pages/reports.js")),
      },
      {
        path: "/profitability",
        label: "Profitability",
        icon: TrendingUp,
        managerial: true,
        Component: lazy(() => import("../pages/profitability.js")),
      },
    ],
  },
  {
    heading: "Work",
    pages: [
      {
        path: "/delivery",
        label: "Scopes of work",
        icon: Gauge,
        Component: lazy(() => import("../pages/delivery.js")),
      },
      {
        path: "/sales",
        label: "Sales pipeline",
        icon: Handshake,
        wide: true,
        Component: lazy(() => import("../pages/sales.js")),
      },
      {
        path: "/content",
        label: "Content",
        icon: Megaphone,
        wide: true,
        Component: lazy(() => import("../pages/content.js")),
      },
      {
        path: "/surveys",
        label: "Surveys",
        icon: ClipboardList,
        managerial: true,
        Component: lazy(() => import("../pages/surveys.js")),
      },
    ],
  },
  {
    heading: "Money",
    pages: [
      {
        path: "/submit-invoice",
        label: "Submit an invoice",
        icon: FilePen,
        Component: lazy(() => import("../pages/submit-invoice.js")),
      },
      {
        path: "/invoices",
        label: "Invoices",
        icon: Receipt,
        managerial: true,
        Component: lazy(() => import("../pages/invoices.js")),
      },
      {
        path: "/statements",
        label: "Statements",
        icon: FileText,
        managerial: true,
        Component: lazy(() => import("../pages/statements.js")),
      },
      {
        path: "/finance",
        label: "Finance",
        icon: Landmark,
        managerial: true,
        Component: lazy(() => import("../pages/finance.js")),
      },
    ],
  },
  {
    heading: "Space",
    pages: [
      {
        path: "/projects",
        label: "Projects",
        icon: Folder,
        managerial: true,
        Component: lazy(() => import("../pages/projects.js")),
      },
      {
        path: "/clients",
        label: "Clients",
        icon: UserRound,
        managerial: true,
        Component: lazy(() => import("../pages/clients.js")),
      },
      {
        path: "/members",
        label: "Members",
        icon: Users,
        managerial: true,
        Component: lazy(() => import("../pages/members.js")),
      },
    ],
  },
];

const SurveyDetail = lazy(() => import("../pages/survey-detail.js"));

/** The page at a path, `/surveys/<id>` included; undefined for one that isn't there. */
export function pageAt(path: string): Page | undefined {
  const pages = GROUPS.flatMap((group) => group.pages);
  const [, first = "", second] = path.split("/");
  const page = pages.find((p) => p.path === `/${first}`);
  if (page && second)
    return first === "surveys"
      ? { ...page, Component: SurveyDetail }
      : undefined;
  return page;
}

const RUNNING_THE_SPACE: Role[] = ["ADMIN", "MANAGER", "BILLING"];

export const runsTheSpace = (role: Role | null): boolean =>
  !!role && RUNNING_THE_SPACE.includes(role);
