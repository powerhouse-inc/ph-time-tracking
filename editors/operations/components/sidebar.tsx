import { Square } from "lucide-react";
import { useEffect, useState } from "react";
import { timesheetApi } from "../lib/api.js";
import { useAuth } from "../lib/auth.js";
import { useMyRole, useMyTimesheet, useWorkspace } from "../lib/hooks.js";
import { GROUPS } from "../lib/modules.js";
import { durationSeconds, formatClock } from "../lib/time.js";
import { ROLE_NAMES } from "../lib/types.js";
import { Link, usePathname } from "../nav.js";
import { Avatar } from "./ui.js";

export function Sidebar({
  canManage,
  onPick,
}: {
  canManage: boolean;
  onPick?: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const role = useMyRole(user?.address);
  const { data: workspace } = useWorkspace();
  const here = `/${pathname.split("/")[1] ?? ""}`;

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 pt-4 pb-3">
        <div className="truncate text-sm font-bold text-ops-mist-100">
          {workspace?.name ?? "Operations"}
        </div>
        <div className="text-xs text-ops-mist-400">Operations</div>
      </div>
      <nav
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-3"
        aria-label="Pages"
      >
        {GROUPS.map((group) => {
          const pages = group.pages.filter((p) => canManage || !p.managerial);
          if (pages.length === 0) return null;
          return (
            <div key={group.heading} className="mb-3">
              <div className="px-2 py-1 text-xs font-medium text-ops-mist-400">
                {group.heading}
              </div>
              {pages.map(({ path, label, icon: Icon }) => (
                <Link
                  key={path}
                  href={path}
                  onClick={onPick}
                  aria-current={here === path ? "page" : undefined}
                  className="ops-nav"
                >
                  <Icon size={16} aria-hidden />
                  {label}
                </Link>
              ))}
            </div>
          );
        })}
      </nav>
      <RunningTimer onPick={onPick} />
      {user && (
        <div className="flex items-center gap-2.5 border-t border-ops-ink-600 px-4 py-3">
          <Avatar seed={user.name} size={28} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-ops-mist-100">
              {user.name}
            </div>
            <div className="truncate text-xs text-ops-mist-400">
              {role ? ROLE_NAMES[role] : "Not a member yet"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** The live timer, on every page, so nobody forgets that it runs. */
function RunningTimer({ onPick }: { onPick?: () => void }) {
  const { user } = useAuth();
  const { timesheet } = useMyTimesheet(user?.address);
  const running = timesheet?.running;
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const isRunning = !!running;
  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [isRunning]);
  if (!running || !timesheet) return null;
  return (
    <div className="mx-2 mb-2 flex items-center gap-2 rounded-lg bg-ops-ink-700 px-3 py-2">
      <Link href="/timer" onClick={onPick} className="min-w-0 flex-1">
        <span className="block truncate text-xs text-ops-mist-300">
          {running.description}
        </span>
        <span className="block text-sm font-semibold text-ops-mist-100 tabular-nums">
          {formatClock(
            durationSeconds(running.start, new Date(now).toISOString()),
          )}
        </span>
      </Link>
      <button
        type="button"
        className="ops-icon-btn text-ops-bad"
        aria-label="Stop the timer"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void timesheetApi
            .stopTimer(timesheet.id)
            .finally(() => setBusy(false));
        }}
      >
        <Square size={14} fill="currentColor" />
      </button>
    </div>
  );
}
