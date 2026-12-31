import { Bot, Plus, Webhook as WebhookIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState, PageHeader } from "../components/ui.js";
import { WebhookDialog } from "../components/webhook-dialog.js";
import { WebhookRow } from "../components/webhook-row.js";
import { reasonOf } from "../data/access.js";
import { useDriveServer } from "../data/drive-data.js";
import { webhooksOf, type Webhook } from "../lib/webhooks.js";

/** How often the list looks whether something was sent, while somebody looks at it. */
const LOOK_AGAIN_MS = 15_000;

type Loaded = { canKeepAddresses: boolean; webhooks: Webhook[] };

export default function IntegrationsPage() {
  const server = useDriveServer();
  return (
    <>
      <PageHeader title="Integrations" />
      <div className="flex max-w-3xl flex-col gap-5">
        {server ? (
          <Webhooks base={server.base} driveId={server.driveId} />
        ) : (
          <EmptyState title="Webhooks aren’t available here">
            <p>
              This space is only in this browser. Webhooks work in a space that
              you share with your team.
            </p>
          </EmptyState>
        )}
        <Bots />
      </div>
    </>
  );
}

function Webhooks({ base, driveId }: { base: string; driveId: string }) {
  const api = useMemo(() => webhooksOf(base, driveId), [base, driveId]);
  const [loaded, setLoaded] = useState<Loaded>();
  const [problem, setProblem] = useState<string>();
  const [editing, setEditing] = useState<Webhook | "new">();
  const load = useCallback(
    () =>
      api.list().then(
        (list) => {
          setLoaded(list);
          setProblem(undefined);
        },
        (error: unknown) => setProblem(reasonOf(error, "load the webhooks")),
      ),
    [api],
  );
  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, LOOK_AGAIN_MS);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <section className="tt-card" aria-label="Webhooks">
      <header className="flex flex-wrap items-center gap-3 border-b border-tt-line px-4 py-3">
        <WebhookIcon size={20} className="text-tt-accent" aria-hidden />
        <div className="min-w-0 flex-1 basis-60!">
          <h2 className="font-semibold">Webhooks</h2>
          <p className="text-xs text-tt-muted">
            Tell a chat or another program who tracked what, moments after it
            happened.
          </p>
        </div>
        <button
          type="button"
          className="tt-btn-primary"
          disabled={!loaded?.canKeepAddresses}
          onClick={() => setEditing("new")}
        >
          <Plus size={16} /> New webhook
        </button>
      </header>
      {problem ? (
        <p role="alert" className="px-4 py-6 text-tt-bad">
          {problem}
        </p>
      ) : !loaded ? (
        <p className="px-4 py-6 text-tt-muted">Loading…</p>
      ) : !loaded.canKeepAddresses ? (
        <div className="px-4 py-6 text-tt-muted">
          <p>
            Webhooks aren’t set up here yet. Ask whoever looks after your
            workspace.
          </p>
          <details className="mt-2 text-xs wrap-anywhere">
            <summary className="cursor-pointer">Technical details</summary>
            PH_WORKFLOWS_SECRETS_MASTER_KEY has to be set. It encrypts the
            addresses of the webhooks.
          </details>
        </div>
      ) : loaded.webhooks.length === 0 ? (
        <p className="px-4 py-6 text-tt-muted">
          No webhooks yet. Power Chat, Slack and Discord work at once, and any
          program that takes JSON.
        </p>
      ) : (
        <ul>
          {loaded.webhooks.map((webhook) => (
            <WebhookRow
              key={webhook.id}
              api={api}
              webhook={webhook}
              onEdit={() => setEditing(webhook)}
              onChanged={load}
            />
          ))}
        </ul>
      )}
      {editing && (
        <WebhookDialog
          api={api}
          webhook={editing === "new" ? undefined : editing}
          onSaved={load}
          onClose={() => setEditing(undefined)}
        />
      )}
    </section>
  );
}

function Bots() {
  return (
    <section className="tt-card" aria-label="Bots in Power Chat">
      <header className="flex items-center gap-3 border-b border-tt-line px-4 py-3">
        <Bot size={20} className="flex-none text-tt-accent" aria-hidden />
        <div>
          <h2 className="font-semibold">Bots in Power Chat</h2>
          <p className="text-xs text-tt-muted">
            Ask “how long did we work on the website this week?” or say “start a
            timer for the review”.
          </p>
        </div>
      </header>
      <ul className="flex list-disc flex-col gap-1.5 py-4 pr-4 pl-9">
        <li>
          To connect one, open the bot’s settings in Power Chat, go to Connected
          apps, and pick this space.
        </li>
        <li>
          A bot has the rights of whoever asks it. A member hears about their
          own time, and an admin about everybody’s.
        </li>
        <li>
          It never has more rights than the person it belongs to, and shows each
          change on a card before it makes it.
        </li>
      </ul>
    </section>
  );
}
