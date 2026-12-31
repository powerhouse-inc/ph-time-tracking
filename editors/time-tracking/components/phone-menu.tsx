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
  // Once the menu has gone the focus goes back, unless something took it since.
  useEffect(() => {
    const before = document.activeElement;
    return () => {
      const isFree = document.activeElement === document.body;
      if (isFree && before instanceof HTMLElement)
        before.focus({ preventScroll: true });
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
