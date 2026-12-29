import { useSetSelectedNode } from "@powerhousedao/reactor-browser";
import { ArrowLeft, Menu } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { useDriveProblem, useDriveWritable } from "../data/drive-data.js";
import { ChangeRefused } from "../lib/api.js";
import { useAuth } from "../lib/auth.js";
import { useMyRole, useWorkspace } from "../lib/hooks.js";
import { pageAt, runsTheSpace } from "../lib/modules.js";
import { toast } from "../lib/toast.js";
import { Link, usePathname } from "../nav.js";
import { FirstRun } from "./first-run.js";
import { Sidebar } from "./sidebar.js";
import { EmptyState } from "./ui.js";

/** Tells the person why a change didn't go through, whichever button it came from. */
function useRefusals() {
  useEffect(() => {
    const tell = (event: PromiseRejectionEvent) => {
      if (!(event.reason instanceof ChangeRefused)) return;
      event.preventDefault();
      toast(event.reason.message, "error");
    };
    window.addEventListener("unhandledrejection", tell);
    return () => window.removeEventListener("unhandledrejection", tell);
  }, []);
}

/** The app's frame: the sidebar, the open page, or the editor of an open document. */
export function AppShell({ children }: { children?: ReactNode }) {
  useRefusals();
  const { user } = useAuth();
  const { data: workspace } = useWorkspace();
  const role = useMyRole(user?.address);
  const writable = useDriveWritable();
  const problem = useDriveProblem();
  const pathname = usePathname();
  const closeDocument = useSetSelectedNode();
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [pathname]);

  // A space whose only admins have left it, or that never had one, can still be run.
  const orphaned = !workspace?.members.some(
    (m) => m.role === "ADMIN" && m.status !== "ARCHIVED" && m.address,
  );
  const canManage = runsTheSpace(role) || orphaned;
  const page = pageAt(pathname);

  if (!workspace) return <FirstRun />;

  return (
    <div className="relative flex h-full">
      <aside className="hidden w-56 flex-none border-r border-ops-ink-600 bg-ops-ink-900 md:block!">
        <Sidebar canManage={canManage} />
      </aside>
      {menuOpen && (
        <Drawer onClose={() => setMenuOpen(false)}>
          <Sidebar canManage={canManage} onPick={() => setMenuOpen(false)} />
        </Drawer>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-ops-ink-600 bg-ops-ink-900 px-3 py-2 md:hidden!">
          <button
            type="button"
            className="ops-icon-btn"
            aria-label="Open the menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={20} />
          </button>
          <span className="truncate text-sm font-semibold text-ops-mist-100">
            {page?.label ?? "Operations"}
          </span>
        </header>
        {problem ? (
          <p role="status" className="ops-banner">
            The server doesn’t answer. You see what was last loaded; the app
            keeps trying.
          </p>
        ) : (
          !writable && (
            <p role="status" className="ops-banner">
              You can look at this space, but not change it. An admin of the
              space can give you that right.
            </p>
          )
        )}
        <main ref={main} className="min-h-0 flex-1 overflow-y-auto">
          {children ? (
            <div className="flex min-h-full flex-col">
              <button
                type="button"
                className="ops-btn-ghost m-3 self-start"
                onClick={() => closeDocument(undefined)}
              >
                <ArrowLeft size={16} /> Back to {page?.label ?? "Operations"}
              </button>
              <div className="min-h-0 flex-1">{children}</div>
            </div>
          ) : (
            <div
              key={pathname}
              className={`mx-auto w-full px-4 py-5 md:px-8! md:py-7! ${
                page?.wide ? "" : "max-w-6xl"
              }`}
            >
              {!page || (page.managerial && !canManage) ? (
                <EmptyState>
                  <p>
                    {page
                      ? "This page is for the people who run the space."
                      : "There is no such page."}
                  </p>
                  <Link href="/" className="ops-link">
                    Go to the dashboard
                  </Link>
                </EmptyState>
              ) : (
                <Suspense fallback={null}>
                  <page.Component />
                </Suspense>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

/** The sidebar over the page, on a phone. */
function Drawer({
  onClose,
  children,
}: {
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      className="ops-drawer"
      onCancel={onClose}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
