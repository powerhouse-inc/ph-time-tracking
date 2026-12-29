import { useLayoutEffect } from "react";

/** Marks the whole page while `on`, for rules about what is around the app. */
export function usePageMark(
  mark: "data-time-tracking-full" | "data-time-tracking-menu",
  on: boolean,
): void {
  useLayoutEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    root.setAttribute(mark, "");
    return () => root.removeAttribute(mark);
  }, [mark, on]);
}
