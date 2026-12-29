import { X } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { dismissToast, useToasts } from "../lib/toast.js";

export function Toaster() {
  const toasts = useToasts();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // Shown anew, it lies over a dialog that opened since the last message.
    ref.current?.hidePopover();
    if (toasts.length > 0) ref.current?.showPopover();
  }, [toasts]);
  return (
    <div ref={ref} popover="manual" role="status" className="tt-toasts">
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
