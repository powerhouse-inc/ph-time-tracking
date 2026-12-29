import type { SurveyStatus } from "../../lib/types.js";
import { StatusChip } from "../fields.js";

const STATUS: Record<SurveyStatus, { label: string; color: string }> = {
  DRAFT: { label: "Draft", color: "#6b7280" },
  OPEN: { label: "Open", color: "#22c55e" },
  CLOSED: { label: "Closed", color: "#ef4444" },
};

export const SurveyStatusChip = ({ status }: { status: SurveyStatus }) => (
  <StatusChip {...STATUS[status]} />
);
