import { X } from "lucide-react";
import { dismissToast, useToasts } from "../lib/toast.js";

export function Toaster() {
  const toasts = useToasts();
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-18 z-60 flex flex-col items-center gap-2 md:bottom-5!"
    >
      {toasts.map(({ id, message, kind, action }) => (
        <div key={id} className="tt-toast" data-kind={kind}>
          <span className="min-w-0 flex-1">{message}</span>
          {action && (
            <button
              type="button"
              className="font-semibold text-tt-pink underline"
              onClick={() => {
                dismissToast(id);
                void action.run();
              }}
            >
              {action.label}
            </button>
          )}
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => dismissToast(id)}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
