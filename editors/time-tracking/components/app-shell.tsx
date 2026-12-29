import { Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { useDriveProblem, useDriveWritable } from "../data/drive-data.js";
import { ChangeRefused } from "../lib/api.js";
import { usePageMark } from "../lib/page-mark.js";
import {
  useMaybeWorkspace,
  useRights,
  useTimeZoneNoted,
} from "../lib/space.js";
import { toast } from "../lib/toast.js";
import { Link, usePathname } from "../nav.js";
import { mayOpen, pageAt, TABS } from "../pages/index.js";
import { FirstRun } from "./first-run.js";
import { PhoneMenu } from "./phone-menu.js";
import { Sidebar } from "./sidebar.js";
import { TimerBar } from "./timer-bar.js";
import { EmptyState } from "./ui.js";

/** Tells the person why a change didn't go through, whichever button it came from. */
function useRefusals() {
  useEffect(() => {
    const tell = (event: PromiseRejectionEvent) => {
      if (!(event.reason instanceof ChangeRefused)) return;
      event.preventDefault();
      toast(event.reason.message, { kind: "error" });
    };
    window.addEventListener("unhandledrejection", tell);
    return () => window.removeEventListener("unhandledrejection", tell);
  }, []);
}

/** The app's frame: the menu, the timer, and the open page. */
export function AppShell() {
  useRefusals();
  useTimeZoneNoted();
  const path = usePathname();
  // Belongs to the page it was opened on: going back closes it, too.
  const [menuOn, setMenuOn] = useState<string>();
  const menuOpen = menuOn === path;
  const isSetUp = !!useMaybeWorkspace();
  usePageMark("data-time-tracking-full", isSetUp && !menuOpen);
  usePageMark("data-time-tracking-menu", isSetUp && menuOpen);
  if (!isSetUp) return <FirstRun />;

  return (
    <div className="relative flex h-full">
      <aside className="hidden w-52 flex-none bg-tt-side md:block!">
        <Sidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col" inert={menuOpen}>
        <TimerBar />
        <Banner />
        <main key={path} className="min-h-0 flex-1 overflow-y-auto">
          <OpenPage path={path} />
        </main>
        <nav
          aria-label="Main pages"
          className="tt-tabs flex flex-none bg-tt-side md:hidden!"
        >
          {TABS.map((page) => (
            <Link
              key={page.path}
              href={page.path}
              aria-current={page.path === path ? "page" : undefined}
              className="tt-tab"
            >
              <page.icon size={20} aria-hidden />
              {page.name}
            </Link>
          ))}
          <button
            type="button"
            className="tt-tab"
            onClick={() => setMenuOn(path)}
          >
            <Menu size={20} aria-hidden />
            More
          </button>
        </nav>
      </div>
      {menuOpen && <PhoneMenu onClose={() => setMenuOn(undefined)} />}
    </div>
  );
}

function Banner() {
  const problem = useDriveProblem();
  const writable = useDriveWritable();
  if (!problem && writable) return null;
  return (
    <p role="status" className="tt-banner">
      {problem
        ? "The server doesn’t answer. You see what was last loaded; the app keeps trying."
        : "You can look at this space, but not change it. An admin of the space can give you that right."}
    </p>
  );
}

function OpenPage({ path }: { path: string }) {
  const page = pageAt(path);
  const rights = useRights();
  const allowed = page && mayOpen(page, rights);
  return (
    <div
      className={`mx-auto w-full max-w-7xl px-3 py-4 md:px-6! md:py-5! ${
        page?.fills ? "flex h-full min-h-96 flex-col" : ""
      }`}
    >
      {allowed ? (
        <page.Component />
      ) : (
        <EmptyState
          title={
            page
              ? "This page is for the people who run the space."
              : "There is no such page."
          }
        >
          <Link href="/" className="tt-link">
            Go to the timer
          </Link>
        </EmptyState>
      )}
    </div>
  );
}
