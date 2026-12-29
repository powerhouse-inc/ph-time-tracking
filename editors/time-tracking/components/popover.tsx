import { useId, useState, type ReactNode } from "react";

/**
 * A button with a small panel under it. The browser shows the panel over
 * everything, closes it on Escape and on a click beside it, and gives the
 * focus back.
 */
export function Popover({
  label,
  className,
  trigger,
  disabled,
  children,
  onOpen,
  onClose,
}: {
  /** What the button is for, read out and shown on hover. */
  label: string;
  className: string;
  trigger: ReactNode;
  disabled?: boolean;
  children: (close: () => void) => ReactNode;
  onOpen?: () => void;
  onClose?: () => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-label={label}
        title={label}
        aria-expanded={open}
        disabled={disabled}
        popoverTarget={id}
      >
        {trigger}
      </button>
      <div
        id={id}
        popover="auto"
        className="tt-popover"
        onBeforeToggle={(event) => {
          if (event.newState === "open") onOpen?.();
        }}
        onToggle={(event) => {
          const opened = event.newState === "open";
          setOpen(opened);
          if (!opened) onClose?.();
        }}
      >
        {open && children(() => document.getElementById(id)?.hidePopover())}
      </div>
    </>
  );
}

/** The choices of a menu that does something at once. */
export function MenuItem({
  onPick,
  danger = false,
  children,
}: {
  onPick: () => void;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`tt-option ${danger ? "text-tt-bad" : ""}`}
      onClick={onPick}
    >
      {children}
    </button>
  );
}
