import { useAuth } from "../../lib/auth.js";
import {
  formatAmount,
  formatTotals,
  isOpenInvoice,
  isOverdue,
  isPaidInvoice,
} from "../../lib/billing.js";
import { fmtDate, plural } from "../../lib/format.js";
import {
  useInvoices,
  useLeadFunnel,
  useMyRole,
  useScopesOfWork,
  useTimesheets,
  useWorkspace,
} from "../../lib/hooks.js";
import { runsTheSpace } from "../../lib/modules.js";
import {
  durationSeconds,
  formatDurationShort,
  startOfWeek,
} from "../../lib/time.js";
import { ListCard } from "../list-card.js";
import { PageHeader, Stat } from "../ui.js";

const ACTIVE_WORK = ["TODO", "IN_PROGRESS", "BLOCKED"];

export function Overview() {
  const { user } = useAuth();
  const canManage = runsTheSpace(useMyRole(user?.address));
  const { data: workspace } = useWorkspace();
  const { data: funnel } = useLeadFunnel();
  const { data: scopes } = useScopesOfWork();
  const { data: invoices } = useInvoices();
  const { data: timesheets } = useTimesheets();

  const weekStart = startOfWeek().getTime();
  const thisWeek = timesheets.map((sheet) =>
    sheet.entries
      .filter((entry) => Date.parse(entry.start) >= weekStart)
      .reduce((sum, entry) => sum + durationSeconds(entry.start, entry.end), 0),
  );
  const loggedBy = thisWeek.filter((seconds) => seconds > 0).length;

  const leads = funnel?.leads ?? [];
  const openLeads = leads
    .filter((lead) => lead.stage !== "WON" && lead.stage !== "LOST")
    .sort((a, b) => (b.estimatedValue ?? 0) - (a.estimatedValue ?? 0));
  const worth = (some: typeof leads) =>
    formatAmount(
      some.reduce((sum, lead) => sum + (lead.estimatedValue ?? 0), 0),
      "USD",
    );
  const won = leads.filter((lead) => lead.stage === "WON");

  const deliverables = scopes.flatMap((scope) => scope.deliverables);
  const activeWork = deliverables.filter(({ status }) =>
    ACTIVE_WORK.includes(status),
  );
  const blocked = activeWork.filter(({ status }) => status === "BLOCKED");

  const unpaid = invoices.filter(isOpenInvoice);
  const overdue = invoices.filter((invoice) => isOverdue(invoice));
  const paid = invoices.filter(isPaidInvoice);

  return (
    <>
      <PageHeader
        title={workspace?.name || "Overview"}
        subtitle="Hours, work, sales and money in one place."
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3!">
        <Stat
          label="Logged this week"
          value={formatDurationShort(thisWeek.reduce((a, b) => a + b, 0))}
          hint={`by ${plural(loggedBy, "person", "people")}`}
          href="/reports"
        />
        <Stat
          label="Work under way"
          value={plural(activeWork.length, "deliverable")}
          hint={
            blocked.length > 0
              ? `${blocked.length} blocked`
              : `of ${deliverables.length}`
          }
          alert={blocked.length > 0}
          href="/delivery"
        />
        <Stat
          label="Open deals"
          value={worth(openLeads)}
          hint={plural(openLeads.length, "deal")}
          href="/sales"
        />
        <Stat
          label="Won"
          value={worth(won)}
          hint={plural(won.length, "deal")}
          href="/sales"
        />
        {canManage && (
          <>
            <Stat
              label="Waiting to be paid"
              value={formatTotals(unpaid)}
              hint={
                overdue.length > 0
                  ? `${overdue.length} overdue`
                  : plural(unpaid.length, "invoice")
              }
              alert={overdue.length > 0}
              href="/invoices"
            />
            <Stat
              label="Paid"
              value={formatTotals(paid)}
              hint={plural(paid.length, "invoice")}
              href="/invoices"
            />
          </>
        )}
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2!">
        <ListCard
          title="Biggest open deals"
          href="/sales"
          empty="No open deals."
          rows={openLeads.slice(0, 5).map((lead) => ({
            key: lead.id,
            name: lead.name,
            about: lead.company ?? undefined,
            end: formatAmount(lead.estimatedValue ?? 0, "USD"),
          }))}
        />
        {canManage && (
          <ListCard
            title="Overdue invoices"
            href="/invoices"
            empty="Nothing is overdue."
            rows={overdue.slice(0, 5).map((invoice) => ({
              key: invoice.id,
              name: invoice.invoiceNo || "No number",
              about: `${invoice.payerName || "No client"}, due ${fmtDate(invoice.dateDue)}`,
              end: formatAmount(invoice.totalPriceTaxIncl, invoice.currency),
            }))}
          />
        )}
      </div>
    </>
  );
}
