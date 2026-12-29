import {
  useSearchParams,
  useSetSearchParams,
} from "@powerhousedao/reactor-browser";
import type { AnchorHTMLAttributes } from "react";

/**
 * The app's own pages, kept in the address as `?page=calendar`, so Back,
 * Forward, a reload and a shared link all land on the same page.
 */
const PARAM = "page";

/** The open page, as a path: `/`, `/calendar`. */
export function usePathname(): string {
  return `/${useSearchParams()[PARAM] ?? ""}`;
}

/** A link to one of the app's pages; a modified click opens a new tab. */
export function Link({
  href,
  onClick,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const params = useSearchParams();
  const setSearch = useSetSearchParams();
  const page = href.slice(1) || undefined;
  const search = new URLSearchParams(params);
  if (page) search.set(PARAM, page);
  else search.delete(PARAM);
  return (
    <a
      {...rest}
      href={`?${search.toString()}`}
      onClick={(event) => {
        onClick?.(event);
        const modified =
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
        if (event.defaultPrevented || event.button !== 0 || modified) return;
        event.preventDefault();
        setSearch({ [PARAM]: page });
      }}
    />
  );
}
