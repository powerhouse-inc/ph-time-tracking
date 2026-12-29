import { useDocumentsInSelectedDrive } from "@powerhousedao/reactor-browser";
import { isAccountTransactionsDocument } from "document-models/account-transactions";
import { isBillingStatementDocument } from "document-models/billing-statement";
import type { LineItemGroup, Wallet } from "document-models/expense-report";
import { useMemo } from "react";
import {
  differsFrom,
  paidFrom,
  syncActions,
  type Dispatch,
} from "../actuals.js";

/** The wallets whose lines no longer match their billing statements. */
export function useWalletSync(wallets: Wallet[], groups: LineItemGroup[]) {
  const documents = useDocumentsInSelectedDrive();
  return useMemo(() => {
    const statements = (documents ?? []).filter(isBillingStatementDocument);
    const outdatedWallets: string[] = [];
    const tagChangedWallets: string[] = [];
    for (const wallet of wallets) {
      const difference = differsFrom(wallet, statements, groups);
      if (!difference || !wallet.wallet) continue;
      outdatedWallets.push(wallet.wallet);
      if (difference === "category") tagChangedWallets.push(wallet.wallet);
    }
    return {
      needsSync: outdatedWallets.length > 0,
      outdatedWallets,
      tagChangedWallets,
    };
  }, [documents, wallets, groups]);
}

/** Brings one wallet's lines up to date with its statements and transactions. */
export function useSyncWallet(
  wallets: Wallet[],
  groups: LineItemGroup[],
  period: { from: string; to: string },
  dispatch: Dispatch,
) {
  const documents = useDocumentsInSelectedDrive();
  return (wallet: Wallet) => {
    if (!documents) return;
    const transactions = documents
      .filter(isAccountTransactionsDocument)
      .find((d) => d.header.id === wallet.accountTransactionsDocumentId);
    syncActions(
      wallet,
      documents.filter(isBillingStatementDocument),
      groups,
      transactions && paidFrom(transactions, wallets, period.from, period.to),
    ).forEach((action) => dispatch(action));
  };
}
