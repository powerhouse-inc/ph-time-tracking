import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** A record's details, over the right side of the page. Escape and a click beside it close it. */
export function Panel({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  /** Leaves the field first, so what was typed in it is saved. */
  const close = () => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
    onClose();
  };
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="ops-panel"
      onCancel={(event) => {
        // A dialog opened from this one closes alone.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        close();
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start gap-3 border-b border-ops-ink-600 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="text-lg font-bold text-ops-mist-100">{title}</div>
            {subtitle && (
              <div className="mt-0.5 text-xs text-ops-mist-300">{subtitle}</div>
            )}
          </div>
          <button
            type="button"
            className="ops-icon-btn"
            aria-label="Close"
            onClick={close}
          >
            <X size={18} />
          </button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
          {children}
        </div>
      </div>
    </dialog>
  );
}
