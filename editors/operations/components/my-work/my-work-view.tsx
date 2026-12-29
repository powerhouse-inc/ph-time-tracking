import { sameAddress } from "../../lib/address.js";
import { useAuth } from "../../lib/auth.js";
import {
  formatAmount,
  STATEMENT_STATUS,
  statusMeta,
} from "../../lib/billing.js";
import { DELIVERABLE_STATUS } from "../../lib/delivery.js";
import { plural } from "../../lib/format.js";
import {
  useBillingStatements,
  useLeadFunnel,
  useMyRole,
  useScopesOfWork,
  useWorkspace,
} from "../../lib/hooks.js";
import { runsTheSpace } from "../../lib/modules.js";
import { useMyTime } from "../../lib/my-time.js";
import { formatDurationShort } from "../../lib/time.js";
import { StatusChip } from "../fields.js";
import { ListCard } from "../list-card.js";
import { EmptyState, PageHeader, Stat } from "../ui.js";

const FINISHED = ["DELIVERED", "WONT_DO", "CANCELED"];

export function MyWorkView() {
  const { user } = useAuth();
  const canManage = runsTheSpace(useMyRole(user?.address));
  const { data: workspace } = useWorkspace();
  const { data: funnel } = useLeadFunnel();
  const { data: scopes } = useScopesOfWork();
  const { data: statements } = useBillingStatements();
  const { weekSeconds } = useMyTime();
  if (!user) return <EmptyState>Sign in to see your work.</EmptyState>;

  const member = workspace?.members.find((m) =>
    sameAddress(m.address, user.address),
  );
  const names = [member?.name, user.name].map((name) => name?.toLowerCase());
  const isMe = (name: string | null) =>
    !!name && names.includes(name.toLowerCase());

  const deliverables = scopes.flatMap((scope) =>
    scope.deliverables
      .filter(
        (d) =>
          !FINISHED.includes(d.status) &&
          ((!!member && d.owner === member.localId) || isMe(d.ownerName)),
      )
      .map((d) => ({ ...d, scope: scope.title })),
  );
  const leads = (funnel?.leads ?? []).filter(
    (lead) => lead.stage !== "WON" && lead.stage !== "LOST" && isMe(lead.owner),
  );
  const mine = statements.filter((statement) => isMe(statement.contributor));

  return (
    <>
      <PageHeader title="My work" subtitle="What is assigned to you." />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3!">
        <Stat
          label="Logged this week"
          value={formatDurationShort(weekSeconds)}
          href="/calendar"
        />
        <Stat
          label="To deliver"
          value={`${deliverables.length}`}
          href="/delivery"
        />
        <Stat label="Open deals" value={`${leads.length}`} href="/sales" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2!">
        <ListCard
          title="To deliver"
          href="/delivery"
          empty="Nothing yet. A deliverable shows here when you are its owner."
          rows={deliverables.map((d) => ({
            key: d.id,
            name: d.title,
            about: d.scope,
            end: <StatusChip {...statusMeta(DELIVERABLE_STATUS, d.status)} />,
          }))}
        />
        <ListCard
          title="Open deals"
          href="/sales"
          empty="No open deals have you as their owner."
          rows={leads.map((lead) => ({
            key: lead.id,
            name: lead.name,
            about: lead.company ?? undefined,
            end: formatAmount(lead.estimatedValue ?? 0, "USD"),
          }))}
        />
        <ListCard
          title="Billing statements"
          href={canManage ? "/statements" : undefined}
          empty="No statement for you yet."
          rows={mine.map((statement) => ({
            key: statement.id,
            name: [
              formatAmount(statement.totalCash, statement.currency),
              statement.totalPowt > 0 &&
                `${formatAmount(statement.totalPowt)} POWT`,
            ]
              .filter(Boolean)
              .join(" + "),
            about: plural(statement.lineItems.length, "line"),
            end: (
              <StatusChip {...statusMeta(STATEMENT_STATUS, statement.status)} />
            ),
          }))}
        />
      </div>
    </>
  );
}
