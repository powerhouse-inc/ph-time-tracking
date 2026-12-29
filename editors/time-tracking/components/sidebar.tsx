import { ROLE_NAMES } from "../lib/roles.js";
import { sameAddress } from "../lib/address.js";
import { useCanManage, useMe, useWorkspace } from "../lib/space.js";
import { Link, usePathname } from "../nav.js";
import { MENU, pageAt, TIME_VIEWS } from "../pages/index.js";
import { Avatar } from "./ui.js";

/** The pages, and who is signed in. */
export function Sidebar({ onPick }: { onPick?: () => void }) {
  const open = pageAt(usePathname());
  // The calendar and the timesheet are other views of the timer's page.
  const here = open && TIME_VIEWS.includes(open) ? TIME_VIEWS[0] : open;
  const { name, members } = useWorkspace();
  const canManage = useCanManage();
  const me = useMe();
  const role = members.find((m) => sameAddress(m.address, me?.address))?.role;

  return (
    <div className="flex h-full flex-col text-tt-sidetext">
      <div className="px-4 pt-4 pb-4">
        <div className="truncate text-base font-bold">{name}</div>
        <div className="text-xs text-tt-sidemuted">Time Tracking</div>
      </div>
      <nav
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-3"
        aria-label="Pages"
      >
        {MENU.map(({ heading, pages }) => (
          <div key={heading} className="mb-4">
            <div className="px-2.5 py-1 text-[11px] font-semibold tracking-wide text-tt-sidemuted uppercase">
              {heading}
            </div>
            {pages
              .filter((page) => canManage || !page.managerial)
              .map((page) => (
                <Link
                  key={page.path}
                  href={page.path}
                  onClick={onPick}
                  aria-current={page === here ? "page" : undefined}
                  className="tt-nav"
                >
                  <page.icon size={17} aria-hidden />
                  {page.name}
                </Link>
              ))}
          </div>
        ))}
      </nav>
      {me && (
        <div className="flex items-center gap-2.5 border-t border-tt-sideon px-4 py-3">
          <Avatar name={me.name} size={30} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{me.name}</div>
            <div className="truncate text-xs text-tt-sidemuted">
              {role ? ROLE_NAMES[role] : "Not in the team yet"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
