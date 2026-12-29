import {
  useSearchParams,
  useSetSearchParams,
} from "@powerhousedao/reactor-browser";
import { useCallback, useMemo, type AnchorHTMLAttributes } from "react";

/**
 * The app's own pages, kept in the address as `?page=calendar`, so Back,
 * Forward, a reload and a shared link all land on the same page.
 */
const PARAM = "page";

const toParam = (path: string) => path.replace(/^\/+/, "") || undefined;

/** The open page, as a path: `/`, `/calendar`, `/surveys/<id>`. */
export function usePathname(): string {
  return `/${useSearchParams()[PARAM] ?? ""}`;
}

export function useRouter() {
  const setSearch = useSetSearchParams();
  const go = useCallback(
    (path: string, replace: boolean) =>
      setSearch({ [PARAM]: toParam(path) }, { replace }),
    [setSearch],
  );
  return useMemo(
    () => ({
      push: (path: string) => go(path, false),
      replace: (path: string) => go(path, true),
    }),
    [go],
  );
}

/** The part of the open page's path after its first segment. */
export function useParams<T extends { id: string }>(): T {
  return { id: usePathname().split("/")[2] ?? "" } as T;
}

/** A link to one of the app's pages; a modified click opens a new tab. */
export function Link({
  href,
  onClick,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const search = new URLSearchParams(params);
  const page = toParam(href);
  if (page) search.set(PARAM, page);
  else search.delete(PARAM);
  return (
    <a
      {...rest}
      href={`?${search.toString()}`}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        router.push(href);
      }}
    />
  );
}
