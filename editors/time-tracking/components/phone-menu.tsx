import { useEffect, useRef } from "react";
import { Sidebar } from "./sidebar.js";

/**
 * The menu over the page, on a phone. No <dialog>, which would lie over
 * Connect's bar of apps: that comes back with it (connect-bar.css).
 */
export function PhoneMenu({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const before = document.activeElement;
    ref.current?.focus();
    const stop = new AbortController();
    const { signal } = stop;
    document.addEventListener(
      "keydown",
      ({ key }) => key === "Escape" && close.current(),
      { signal },
    );
    // Turned on its side, a screen may be wide enough for the menu itself.
    matchMedia("(width >= 48rem)").addEventListener(
      "change",
      () => close.current(),
      { signal },
    );
    return () => {
      stop.abort();
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  return (
    <div
      className="tt-menu"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-label="Menu"
        tabIndex={-1}
        className="outline-none"
      >
        <Sidebar onPick={onClose} />
      </div>
    </div>
  );
}
