import { useSyncExternalStore } from "react";

export interface Toast {
  id: number;
  message: string;
  kind: "error" | "info";
  /** What the person can still do about it, such as undoing it. */
  action?: { label: string; run: () => unknown };
}

let toasts: Toast[] = [];
const listeners = new Set<() => void>();
let nextId = 1;

function set(next: Toast[]) {
  toasts = next;
  for (const listener of listeners) listener();
}

/**
 * Shows a message for a while; one that is already on screen starts over. One
 * with an action stays: its Undo is for something else than the next one's.
 */
export function toast(
  message: string,
  { kind = "info", action }: Partial<Pick<Toast, "kind" | "action">> = {},
) {
  const id = nextId++;
  set([
    ...toasts.filter(
      (t) => t.message !== message || t.kind !== kind || t.action,
    ),
    { id, message, kind, action },
  ]);
  setTimeout(() => dismissToast(id), kind === "error" || action ? 8000 : 3500);
}

export const dismissToast = (id: number) =>
  set(toasts.filter((t) => t.id !== id));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useToasts = () => useSyncExternalStore(subscribe, () => toasts);
