import { useEffect, useRef, type Ref } from "react";
import type { Stage } from "../phone/phone-sidebar.js";
import { Sidebar } from "./sidebar.js";

/**
 * The menu over the page, on a phone. No <dialog>, which would lie over
 * Connect's bar of apps: that comes with it (phone/phone-sidebar.ts).
 */
export function PhoneMenu({
  ref,
  stage,
  onClose,
}: {
  ref: Ref<HTMLDivElement>;
  stage: NonNullable<Stage>;
  onClose: () => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  const isOpen = stage === "open";
  // The page behind takes the focus again only once the menu has gone.
  useEffect(() => {
    const before = document.activeElement;
    return () => {
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    menu.current?.focus({ preventScroll: true });
    const escape = ({ key }: KeyboardEvent) =>
      key === "Escape" && close.current();
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [isOpen]);
  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Menu"
      inert={!isOpen}
      data-app-sidebar={stage}
    >
      <button
        type="button"
        data-app-dim
        aria-label="Close the menu"
        onClick={onClose}
      />
      <div
        ref={menu}
        data-app-drawer
        tabIndex={-1}
        className="w-64 max-w-[85%] bg-tt-side outline-none"
      >
        <Sidebar onPick={onClose} />
      </div>
    </div>
  );
}
