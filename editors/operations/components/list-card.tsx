import type { ReactNode } from "react";
import { Link } from "../nav.js";

/** A short list under a heading, with the page it comes from behind the heading. */
export function ListCard({
  title,
  href,
  empty,
  rows,
}: {
  title: string;
  href?: string;
  /** What it says without rows. */
  empty: string;
  rows: { key: string; name: string; about?: string; end: ReactNode }[];
}) {
  return (
    <section className="ops-card min-w-0 self-start">
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-ops-ink-600 px-4">
        <h2 className="text-sm font-semibold text-ops-mist-100">{title}</h2>
        {href && (
          <Link href={href} className="ops-link text-xs">
            See all
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-5 text-sm text-ops-mist-300">{empty}</p>
      ) : (
        <ul className="divide-y divide-ops-ink-600">
          {rows.map(({ key, name, about, end }) => (
            <li key={key} className="flex items-center gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-ops-mist-100">
                  {name}
                </span>
                {about && (
                  <span className="block truncate text-xs text-ops-mist-300">
                    {about}
                  </span>
                )}
              </span>
              <span className="flex-none text-right text-ops-mist-200 tabular-nums">
                {end}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
