import { dismissToast, useToasts, type ToastKind } from "../lib/toast.js";

const EDGE: Record<ToastKind, string> = {
  error: "var(--color-ops-bad)",
  success: "var(--color-ops-good)",
  info: "var(--color-ops-info)",
};

export function Toaster() {
  const toasts = useToasts();
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-60 flex flex-col items-end gap-2"
    >
      {toasts.map((toast) => (
        <button
          key={toast.id}
          type="button"
          title="Dismiss"
          onClick={() => dismissToast(toast.id)}
          className="ops-toast ops-card pointer-events-auto max-w-sm border-l-4! px-4 py-2.5 text-left text-sm text-ops-mist-100"
          style={{ borderLeftColor: EDGE[toast.kind] }}
        >
          {toast.message}
        </button>
      ))}
    </div>
  );
}
