import { useSetSelectedNode } from "@powerhousedao/reactor-browser";
import { useState, type ReactNode } from "react";
import { createFinanceDocument, type FinanceKind } from "../../lib/api.js";
import { formatAmount } from "../../lib/billing.js";
import {
  accountTypeMeta,
  amountUnit,
  expenseStatusMeta,
  formatAmountCurrency,
  kycMeta,
} from "../../lib/finance.js";
import { fmtDate, plural } from "../../lib/format.js";
import {
  useAccountLists,
  useAccountTransactions,
  useExpenseReports,
  useSnapshotReports,
} from "../../lib/hooks.js";
import { StatusChip } from "../fields.js";
import { EmptyState, PageHeader, Tabs } from "../ui.js";

const KINDS: { key: FinanceKind; label: string; add: string }[] = [
  { key: "accounts", label: "Accounts", add: "New account list" },
  { key: "transactions", label: "Transactions", add: "New transactions" },
  { key: "expense", label: "Expense reports", add: "New expense report" },
  { key: "snapshot", label: "Snapshots", add: "New snapshot" },
];

/** What the finance documents say; each one opens in the editor made for it. */
export function FinanceView() {
  const [kind, setKind] = useState<FinanceKind>("accounts");
  const [busy, setBusy] = useState(false);
  const open = useSetSelectedNode();

  return (
    <>
      <PageHeader
        title="Finance"
        subtitle="Accounts, their transactions, and the reports made from them."
        action={
          <button
            type="button"
            className="ops-btn-primary"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void createFinanceDocument(kind)
                .then(open)
                .finally(() => setBusy(false));
            }}
          >
            {KINDS.find(({ key }) => key === kind)?.add}
          </button>
        }
      />
      <Tabs label="Kind" tabs={KINDS} value={kind} onPick={setKind} />
      {kind === "accounts" && <AccountLists onOpen={open} />}
      {kind === "transactions" && <Transactions onOpen={open} />}
      {kind === "expense" && <ExpenseReports onOpen={open} />}
      {kind === "snapshot" && <Snapshots onOpen={open} />}
    </>
  );
}

type Opens = { onOpen: (id: string) => void };

const short = (address: string | null) =>
  !address
    ? "–"
    : address.length <= 14
      ? address
      : `${address.slice(0, 8)}…${address.slice(-6)}`;
const period = (start: string | null, end: string | null) =>
  start || end ? `${fmtDate(start)} to ${fmtDate(end)}` : "No period yet";

function Table({
  heads,
  rows,
}: {
  heads: string[];
  rows: { key: string; cells: ReactNode[] }[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-ops-ink-600 text-xs text-ops-mist-300">
            {heads.map((head) => (
              <th key={head} className="px-4 py-2 font-normal">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr
              key={key}
              className="border-b border-ops-ink-600 last:border-0!"
            >
              {cells.map((cell, index) => (
                <td
                  key={heads[index]}
                  className="px-4 py-2.5 whitespace-nowrap"
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One document's rows, under its name. */
function DocumentCard({
  name,
  about,
  onOpen,
  children,
}: {
  name: string;
  about: ReactNode;
  onOpen: () => void;
  children?: ReactNode;
}) {
  return (
    <section className="ops-card">
      <div className="flex min-h-14 items-center gap-3 px-4 py-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold text-ops-mist-100">{name}</h2>
          <div className="text-xs text-ops-mist-300">{about}</div>
        </div>
        <button type="button" className="ops-btn-ghost" onClick={onOpen}>
          Open
        </button>
      </div>
      {children}
    </section>
  );
}

const Cards = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-4">{children}</div>
);

function AccountLists({ onOpen }: Opens) {
  const { data: lists } = useAccountLists();
  if (lists.length === 0)
    return (
      <EmptyState>
        No accounts yet. Start a list and add the wallets you use.
      </EmptyState>
    );
  return (
    <Cards>
      {lists.map((list) => (
        <DocumentCard
          key={list.id}
          name={list.name}
          about={plural(list.accounts.length, "account")}
          onOpen={() => onOpen(list.id)}
        >
          {list.accounts.length > 0 && (
            <Table
              heads={["Name", "Address", "Type", "Identity check", "Chain"]}
              rows={list.accounts.map((account) => ({
                key: account.id,
                cells: [
                  <strong key="name" className="font-medium text-ops-mist-100">
                    {account.name || "–"}
                  </strong>,
                  <span
                    key="address"
                    className="font-mono text-xs"
                    title={account.account}
                  >
                    {short(account.account)}
                  </span>,
                  <StatusChip key="type" {...accountTypeMeta(account.type)} />,
                  account.kycAmlStatus ? (
                    <StatusChip key="kyc" {...kycMeta(account.kycAmlStatus)} />
                  ) : (
                    "–"
                  ),
                  account.chain.join(", ") || "–",
                ],
              }))}
            />
          )}
        </DocumentCard>
      ))}
    </Cards>
  );
}

function Transactions({ onOpen }: Opens) {
  const { data: documents } = useAccountTransactions();
  if (documents.length === 0)
    return (
      <EmptyState>
        No transactions yet. They are kept for one account at a time.
      </EmptyState>
    );
  return (
    <Cards>
      {documents.map((document) => (
        <DocumentCard
          key={document.id}
          name={document.account.name || document.name}
          about={`${short(document.account.account)} · ${plural(document.transactions.length, "transaction")}`}
          onOpen={() => onOpen(document.id)}
        >
          {document.transactions.length > 0 && (
            <Table
              heads={["Direction", "With", "Amount", "When", "Transaction"]}
              rows={document.transactions.map((t) => ({
                key: t.id,
                cells: [
                  t.direction === "INFLOW" ? "In" : "Out",
                  <span
                    key="with"
                    className="font-mono text-xs"
                    title={t.counterParty ?? undefined}
                  >
                    {short(t.counterParty)}
                  </span>,
                  <span key="amount" className="tabular-nums">
                    {formatAmountCurrency(t.amount)}
                    {t.token && !amountUnit(t.amount) ? ` ${t.token}` : ""}
                  </span>,
                  fmtDate(t.datetime),
                  <span
                    key="hash"
                    className="font-mono text-xs"
                    title={t.txHash}
                  >
                    {short(t.txHash)}
                  </span>,
                ],
              }))}
            />
          )}
        </DocumentCard>
      ))}
    </Cards>
  );
}

function ExpenseReports({ onOpen }: Opens) {
  const { data: reports } = useExpenseReports();
  if (reports.length === 0)
    return <EmptyState>No expense reports yet.</EmptyState>;
  return (
    <Cards>
      {reports.map((report) => (
        <DocumentCard
          key={report.id}
          name={report.name}
          about={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StatusChip {...expenseStatusMeta(report.status)} />
              <span>{period(report.periodStart, report.periodEnd)}</span>
              <span>{plural(report.walletCount, "wallet")}</span>
              <span>
                {formatAmount(report.totalActuals)} spent of{" "}
                {formatAmount(report.totalBudget)}
              </span>
            </span>
          }
          onOpen={() => onOpen(report.id)}
        />
      ))}
    </Cards>
  );
}

function Snapshots({ onOpen }: Opens) {
  const { data: reports } = useSnapshotReports();
  if (reports.length === 0) return <EmptyState>No snapshots yet.</EmptyState>;
  return (
    <Cards>
      {reports.map((report) => (
        <DocumentCard
          key={report.id}
          name={report.reportName || report.name}
          about={`${period(report.periodStart, report.periodEnd)} · ${plural(report.accountCount, "account")} · ${formatAmount(report.netInflow)} in, ${formatAmount(report.netOutflow)} out`}
          onOpen={() => onOpen(report.id)}
        />
      ))}
    </Cards>
  );
}
