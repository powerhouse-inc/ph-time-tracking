import { Menu } from "lucide-react";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { TimetrackingWorkspace } from "document-models/timetracking-workspace";
import { Notice } from "../data/access-gate.js";
import { useDriveReading, useDriveWritable } from "../data/drive-data.js";
import { ChangeRefused } from "../lib/api.js";
import {
  SpaceProvider,
  useAppIcon,
  useMaybeWorkspace,
  useRights,
  useTimeZoneNoted,
} from "../lib/space.js";
import { toast } from "../lib/toast.js";
import { useBusy } from "../lib/use-busy.js";
import { Link, usePathname } from "../nav.js";
import { PAGE_CONTENTS } from "../pages/index.js";
import { mayOpen, pageAt, TABS, type Page } from "../pages/list.js";
import { usePhone, usePhoneSidebar } from "../phone/phone-sidebar.js";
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

/** The space, or what there is to do before it can be shown. */
export function AppShell() {
  useRefusals();
  const workspace = useMaybeWorkspace();
  const { failed, lists } = useDriveReading();
  if (workspace)
    return (
      <SpaceProvider workspace={workspace}>
        <Frame />
      </SpaceProvider>
    );
  // One that is there but wasn't read must not be set up a second time.
  const isThere = lists(TimetrackingWorkspace.documentModel.global.id);
  return failed || isThere ? <Unread /> : <FirstRun />;
}

function Unread() {
  const { readAgain, unsaved } = useDriveReading();
  const [busy, run] = useBusy();
  return (
    <Notice title="Your time didn’t load">
      <p>
        The server doesn’t answer. Nothing is lost: what was saved is on the
        server.
      </p>
      {unsaved && <p>{UNSAVED}</p>}
      <button
        type="button"
        className="tt-btn-primary"
        disabled={busy}
        onClick={() => run(readAgain)}
      >
        {busy ? "Loading…" : "Try again"}
      </button>
    </Notice>
  );
}

const narrow = () => matchMedia("(width < 48rem)");
const followNarrow = (listener: () => void) => {
  const query = narrow();
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};
const isNarrowNow = () => narrow().matches;

/** The app's frame: the menu, the timer, and the open page. */
function Frame() {
  useTimeZoneNoted();
  useAppIcon(useRights().controls);
  const path = usePathname();
  return (
    <WithMenu path={path}>
      <TimerBar />
      <Banner />
      <main key={path} className="min-h-0 flex-1 overflow-y-auto">
        <OpenPage path={path} />
      </main>
    </WithMenu>
  );
}

/** The page with its menu, which comes and goes without drawing the page anew. */
function WithMenu({ path, children }: { path: string; children: ReactNode }) {
  // A phone on its side is wide, and has no room for the menu beside the page.
  const isPhone = usePhone();
  const isNarrow = useSyncExternalStore(followNarrow, isNarrowNow);
  const isOver = isPhone || isNarrow;
  const [menuOpen, setMenuOpen] = useState(false);
  if (menuOpen && !isOver) setMenuOpen(false);
  const closeMenu = () => setMenuOpen(false);
  const { stage, page, drawer, behind } = usePhoneSidebar({
    on: isOver,
    open: menuOpen,
    onOpen: () => {
      // The keyboard would cover the menu, and come back after it.
      (document.activeElement as HTMLElement | null)?.blur();
      setMenuOpen(true);
    },
    onClose: closeMenu,
  });

  return (
    <div className="relative flex h-full">
      {!isOver && (
        <aside className="w-52 flex-none bg-tt-side">
          <Sidebar />
        </aside>
      )}
      <div ref={page} className="flex min-w-0 flex-1 flex-col" inert={behind}>
        {children}
        {isOver && (
          <nav
            aria-label="Main pages"
            className="tt-tabs flex flex-none bg-tt-side"
          >
            {TABS.map((tab) => (
              <Link
                key={tab.path}
                href={tab.path}
                aria-current={tab.path === path ? "page" : undefined}
                className="tt-tab"
              >
                <tab.icon size={20} aria-hidden />
                {tab.name}
              </Link>
            ))}
            <button
              type="button"
              className="tt-tab"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={20} aria-hidden />
              More
            </button>
          </nav>
        )}
      </div>
      <div data-app-place="">
        {stage && <PhoneMenu ref={drawer} stage={stage} onClose={closeMenu} />}
      </div>
    </div>
  );
}

const UNSAVED =
  "The server doesn’t answer. Your last changes aren’t saved yet. They are kept on this device and sent as soon as it answers again.";

function Banner() {
  const { failed, unsaved } = useDriveReading();
  const writable = useDriveWritable();
  if (!failed && !unsaved && writable) return null;
  return (
    <p role="status" className="tt-banner">
      {unsaved
        ? UNSAVED
        : failed
          ? "The server doesn’t answer. You see what was last loaded; the app keeps trying."
          : "You can look at this space, but not change it. An admin of the space can give you that right."}
    </p>
  );
}

function OpenPage({ path }: { path: string }) {
  const page = pageAt(path);
  const rights = useRights();
  return (
    <div
      className={`mx-auto w-full max-w-7xl px-3 py-4 md:px-6! md:py-5! ${
        page?.fills ? "flex h-full min-h-96 flex-col" : ""
      }`}
    >
      {page && mayOpen(page, rights) ? (
        <Contents page={page} />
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

function Contents({ page }: { page: Page }) {
  const Content = PAGE_CONTENTS[page.path];
  return <Content />;
}
