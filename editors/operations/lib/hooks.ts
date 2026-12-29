import type { PHDocument } from "document-model";
import { useMemo } from "react";
import { useDriveDocuments } from "../data/drive-data.js";
import { sameAddress } from "./address.js";
import {
  readAccountLists,
  readAccountTransactions,
  readBillingStatements,
  readContentItems,
  readExpenseReports,
  readInvoices,
  readLeadFunnel,
  readScopesOfWork,
  readSnapshotReports,
  readSurveys,
  readTimesheets,
  readWorkspace,
} from "./read.js";
import type { Role } from "./types.js";

/** What the drive holds, as one kind of thing. It suspends while the drive first loads. */
const reading =
  <T>(read: (documents: readonly PHDocument[]) => T) =>
  (): { data: T } => {
    const documents = useDriveDocuments();
    const data = useMemo(() => read(documents), [documents]);
    return { data };
  };

export const useWorkspace = reading(readWorkspace);
export const useTimesheets = reading(readTimesheets);
export const useLeadFunnel = reading(readLeadFunnel);
export const useScopesOfWork = reading(readScopesOfWork);
export const useInvoices = reading(readInvoices);
export const useBillingStatements = reading(readBillingStatements);
export const useAccountLists = reading(readAccountLists);
export const useAccountTransactions = reading(readAccountTransactions);
export const useExpenseReports = reading(readExpenseReports);
export const useSnapshotReports = reading(readSnapshotReports);
export const useSurveys = reading(readSurveys);
export const useContentItems = reading(readContentItems);

export function useMyTimesheet(address: string | null | undefined) {
  const { data: sheets } = useTimesheets();
  const timesheet =
    sheets.find((sheet) => sameAddress(sheet.ownerAddress, address)) ?? null;
  return { timesheet, sheets };
}

/** The role the workspace gives this person; null for someone it doesn't list. */
export function useMyRole(address: string | null | undefined): Role | null {
  const { data: workspace } = useWorkspace();
  const member = workspace?.members.find(
    (m) => m.status !== "ARCHIVED" && sameAddress(m.address, address),
  );
  return member?.role ?? null;
}
