import { useState } from "react";

/** Whether a change is under way, and how to run one; its failure is told by the shell. */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const run = (work: () => Promise<unknown>) => {
    setBusy(true);
    void work().finally(() => setBusy(false));
  };
  return [busy, run] as const;
}
