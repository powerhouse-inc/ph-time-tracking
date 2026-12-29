/**
 * The spending a wallet's lines should show: actuals from its billing
 * statements, payments from its transactions.
 */
import { generateId } from "document-model";
import type { AccountTransactionsDocument } from "document-models/account-transactions";
import type { BillingStatementDocument } from "document-models/billing-statement";
import {
  actions,
  type LineItem,
  type LineItemGroup,
  type useSelectedExpenseReportDocument,
  type Wallet,
} from "document-models/expense-report";
import { isSwapAddress } from "../snapshot-report-editor/utils/flowTypeCalculations.js";

export type Dispatch = NonNullable<
  ReturnType<typeof useSelectedExpenseReportDocument>[1]
>;
type LineAction = ReturnType<
  typeof actions.addLineItem | typeof actions.updateLineItem
>;

/** The group every expense report has for what fits nowhere else. */
const UNCATEGORIZED = "121482a1-b69f-4511-g46f-267c24450238";
const DOLLARS = ["USDC", "USDT", "USDS", "DAI", "GUSD", "TUSD"];
const CENT = 0.01;

const linesOf = (wallet: Wallet) =>
  (wallet.lineItems ?? []).filter((line): line is LineItem => !!line);
const groupOf = (line: LineItem) => line.group ?? UNCATEGORIZED;

function statementsOf(
  wallet: Wallet,
  statements: readonly BillingStatementDocument[],
) {
  const ids = new Set(wallet.billingStatements ?? []);
  return statements.filter((statement) => ids.has(statement.header.id));
}

/** What the statements bill for each group, by the "expense-account" tag. */
export function billedByGroup(
  statements: readonly BillingStatementDocument[],
  groups: readonly LineItemGroup[],
): Map<string, number> {
  const billed = new Map<string, number>();
  for (const { state } of statements)
    for (const line of state.global.lineItems) {
      const label = line.lineItemTag.find(
        (tag) => tag.dimension === "expense-account",
      )?.label;
      const group =
        (label && groups.find((g) => g.label === label)?.id) || UNCATEGORIZED;
      billed.set(group, (billed.get(group) ?? 0) + line.totalPriceCash);
    }
  return billed;
}

/** The dollars that left the wallet for others in a period; swaps and moves between the report's own wallets aren't spending. */
export function paidFrom(
  { state }: AccountTransactionsDocument,
  own: readonly Wallet[],
  from: string,
  to: string,
): number {
  const [start, end] = [Date.parse(from), Date.parse(to)];
  const addresses = new Set(own.map((w) => w.wallet?.toLowerCase()));
  return state.global.transactions.reduce((sum, transaction) => {
    const { amount, counterParty, direction } = transaction;
    const at = Date.parse(transaction.datetime);
    const unit = amount.unit || transaction.details.token;
    return direction === "OUTFLOW" &&
      at >= start &&
      at <= end &&
      DOLLARS.includes(unit) &&
      !isSwapAddress(counterParty) &&
      !(counterParty && addresses.has(counterParty.toLowerCase()))
      ? sum + (Number(amount.value) || 0)
      : sum;
  }, 0);
}

/** Whether the lines differ from the statements: in how much, or only in which category. */
export function differsFrom(
  wallet: Wallet,
  statements: readonly BillingStatementDocument[],
  groups: readonly LineItemGroup[],
): "amount" | "category" | null {
  if (!wallet.billingStatements?.length) return null;
  const left = billedByGroup(statementsOf(wallet, statements), groups);
  for (const line of linesOf(wallet))
    left.set(
      groupOf(line),
      (left.get(groupOf(line)) ?? 0) - (line.actuals ?? 0),
    );
  const rest = [...left.values()];
  if (rest.every((value) => Math.abs(value) < CENT)) return null;
  const total = rest.reduce((sum, value) => sum + value, 0);
  return Math.abs(total) < CENT ? "category" : "amount";
}

/**
 * The actions that bring the wallet's lines up to date. A group has one line;
 * a group the statements no longer name goes back to nothing, so a line that
 * changed its category isn't counted twice.
 */
export function syncActions(
  wallet: Wallet,
  statements: readonly BillingStatementDocument[],
  groups: readonly LineItemGroup[],
  paid?: number,
): LineAction[] {
  const address = wallet.wallet;
  if (!address) return [];
  const lines = linesOf(wallet);
  const billed = billedByGroup(statementsOf(wallet, statements), groups);
  if (wallet.billingStatements?.length)
    for (const line of lines)
      if (!billed.has(groupOf(line))) billed.set(groupOf(line), 0);
  if (paid !== undefined && !billed.has(UNCATEGORIZED))
    billed.set(UNCATEGORIZED, 0);

  // Payments can't be told apart by category, so what no line names is left over.
  const named = lines
    .filter((line) => groupOf(line) !== UNCATEGORIZED)
    .reduce((sum, line) => sum + (line.payments ?? 0), 0);

  return [...billed].flatMap(([group, actuals]): LineAction[] => {
    const [line, ...others] = lines.filter((l) => groupOf(l) === group);
    const payments =
      group === UNCATEGORIZED && paid !== undefined
        ? paid - named
        : (line?.payments ?? 0);
    if (!line)
      return [
        actions.addLineItem({
          wallet: address,
          lineItem: {
            id: generateId(),
            label: groups.find((g) => g.id === group)?.label ?? "Uncategorized",
            group,
            budget: 0,
            actuals,
            forecast: 0,
            payments,
            comments: null,
          },
        }),
      ];
    return [line, ...others].flatMap((l, index) => {
      const next =
        index === 0 ? { actuals, payments } : { actuals: 0, payments: 0 };
      return l.id &&
        (l.actuals !== next.actuals || l.payments !== next.payments)
        ? [
            actions.updateLineItem({
              wallet: address,
              lineItemId: l.id,
              ...next,
            }),
          ]
        : [];
    });
  });
}
