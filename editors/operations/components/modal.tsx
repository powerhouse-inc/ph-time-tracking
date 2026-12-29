import { useEffect, useRef, type ReactNode } from "react";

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
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="ops-modal"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="p-5">
        <h2 className="mb-4 text-base font-bold text-ops-mist-100">{title}</h2>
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
      <div className="text-sm text-ops-mist-300">{children}</div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="ops-btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="ops-btn-danger"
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
