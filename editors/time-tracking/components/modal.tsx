import { useEffect, useRef, type ReactNode } from "react";
import { useBackdrop } from "../lib/use-backdrop.js";

/**
 * A dialog over the page. The browser keeps the keyboard inside it, closes it
 * on Escape, and gives the focus back to what opened it.
 */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdrop = useBackdrop(onClose);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="tt-modal"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      {...backdrop}
    >
      <div className="p-5">
        <h2 className="mb-4 text-base font-bold text-tt-text">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

/** Asks before something that can't be undone. */
export function Confirm({
  title,
  action,
  children,
  onConfirm,
  onClose,
}: {
  title: string;
  /** What the button that goes ahead says. */
  action: string;
  children: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="text-sm text-tt-muted">{children}</div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="tt-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="tt-btn-danger"
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {action}
        </button>
      </div>
    </Modal>
  );
}
