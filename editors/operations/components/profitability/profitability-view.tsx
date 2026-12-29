import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import { formatAmount } from "../../lib/billing.js";
import { useInvoices, useTimesheets, useWorkspace } from "../../lib/hooks.js";
import { computeProfitability } from "../../lib/profitability.js";
import { EmptyState, PageHeader, Stat } from "../ui.js";

const COLUMNS =
  "grid w-full min-w-[34rem] grid-cols-[minmax(10rem,1fr)_7rem_7rem_7rem] items-center gap-3 px-4";
const dollars = (value: number) => formatAmount(value, "USD");

export function ProfitabilityView() {
  const { data: workspace } = useWorkspace();
  const { data: timesheets } = useTimesheets();
  const { data: invoices } = useInvoices();
  const [open, setOpen] = useState<string | null>(null);

  const { clients, totals } = useMemo(
    () =>
      computeProfitability(
        workspace?.clients ?? [],
        workspace?.projects ?? [],
        timesheets,
        invoices,
      ),
    [workspace, timesheets, invoices],
  );
  const rows = clients.filter((c) => c.trackedValue > 0 || c.invoiced > 0);

  return (
    <>
      <PageHeader
        title="Profitability"
        subtitle="What billable hours are worth, and how much of it was invoiced. In dollars, without tax."
      />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3!">
        <Stat label="Worth of the hours" value={dollars(totals.trackedValue)} />
        <Stat label="Invoiced" value={dollars(totals.invoiced)} />
        <Stat label="Still to invoice" value={dollars(totals.unbilled)} />
      </div>
      {rows.length === 0 ? (
        <EmptyState>
          Log billable hours on a project that has a client and an hourly rate.
          What they are worth shows here.
        </EmptyState>
      ) : (
        <div className="ops-card overflow-x-auto">
          <div
            className={`${COLUMNS} border-b border-ops-ink-600 py-2 text-xs text-ops-mist-300`}
          >
            <span>Client</span>
            <span className="text-right">Hours' worth</span>
            <span className="text-right">Invoiced</span>
            <span className="text-right">To invoice</span>
          </div>
          {rows.map((client) => (
            <div
              key={client.clientId}
              className="border-b border-ops-ink-600 last:border-0!"
            >
              <button
                type="button"
                aria-expanded={open === client.clientId}
                className={`${COLUMNS} min-h-11 text-left hover:bg-ops-ink-700!`}
                onClick={() =>
                  setOpen(open === client.clientId ? null : client.clientId)
                }
              >
                <span className="flex min-w-0 items-center gap-2 font-medium text-ops-mist-100">
                  <ChevronDown
                    size={16}
                    className={`flex-none text-ops-mist-400 ${open === client.clientId ? "" : "-rotate-90"}`}
                  />
                  <span className="truncate">{client.name}</span>
                </span>
                {[client.trackedValue, client.invoiced, client.unbilled].map(
                  (value, index) => (
                    <span key={index} className="text-right tabular-nums">
                      {formatAmount(value)}
                    </span>
                  ),
                )}
              </button>
              {open === client.clientId &&
                client.projects.map((project) => (
                  <div
                    key={project.projectId}
                    className={`${COLUMNS} py-1.5 text-xs text-ops-mist-300`}
                  >
                    <span className="truncate pl-6">
                      {project.name}: {project.billableHours.toFixed(1)} h ×{" "}
                      {project.rate ? formatAmount(project.rate) : "no rate"}
                    </span>
                    <span className="text-right tabular-nums">
                      {formatAmount(project.trackedValue)}
                    </span>
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-ops-mist-300">
        An invoice counts for the client whose name it is made out to. Drafts
        and invoices in other currencies are left out.
      </p>
    </>
  );
}
