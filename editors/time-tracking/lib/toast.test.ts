import { expect, it, vi } from "vitest";
import { toast, useToasts } from "./toast.js";

vi.mock("react", () => ({
  useSyncExternalStore: (_: unknown, snapshot: () => unknown) => snapshot(),
}));

it("shows a message once, but keeps each one that can still be undone", () => {
  vi.useFakeTimers();
  const shown = () => useToasts().map(({ message }) => message);
  toast("Saved");
  toast("Saved");
  expect(shown()).toEqual(["Saved"]);
  const undone: number[] = [];
  for (const one of [1, 2])
    toast("Deleted", {
      action: { label: "Undo", run: () => undone.push(one) },
    });
  expect(shown()).toEqual(["Saved", "Deleted", "Deleted"]);
  for (const { action } of useToasts()) action?.run();
  expect(undone).toEqual([1, 2]);
  vi.runAllTimers();
  expect(shown()).toEqual([]);
  vi.useRealTimers();
});
