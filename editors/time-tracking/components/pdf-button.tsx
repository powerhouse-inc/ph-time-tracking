import { FileDown } from "lucide-react";
import { useBusy } from "../lib/use-busy.js";
import type { PrintedReport } from "../lib/pdf/save-report.js";
import { toast } from "../lib/toast.js";

/** Saves what a page shows as a PDF file. */
export function PdfButton({
  report,
  disabled,
}: {
  report: () => PrintedReport;
  disabled?: boolean;
}) {
  const [busy, run] = useBusy();
  const save = async () => {
    try {
      const { savePdf } = await import("../lib/pdf/save-report.js");
      savePdf(report());
    } catch (cause) {
      console.error("Time Tracking: no PDF", cause);
      toast("The PDF couldn’t be made. Reload the page and try again.", {
        kind: "error",
      });
    }
  };
  return (
    <button
      type="button"
      className="tt-btn-ghost"
      disabled={busy || disabled}
      onClick={() => run(save)}
    >
      <FileDown size={16} /> {busy ? "Making the PDF…" : "PDF"}
    </button>
  );
}
