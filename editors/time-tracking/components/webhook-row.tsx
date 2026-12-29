import {
  History,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Send,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { dayName, formatTimeOfDay, localDayKey } from "../lib/time.js";
import { toast } from "../lib/toast.js";
import { useBusy } from "../lib/use-busy.js";
import {
  EVENTS,
  type Delivery,
  type Webhook,
  type WebhookApi,
} from "../lib/webhooks.js";
import { Confirm } from "./modal.js";
import { MenuItem, Popover } from "./popover.js";

const when = (iso: string) =>
  `${dayName(localDayKey(new Date(iso)))}, ${formatTimeOfDay(iso)}`;

/** How it is doing, and in which colour that is said. */
function stateOf(webhook: Webhook): [text: string, color: string] {
  if (webhook.stopped === "MAKER_LEFT")
    return [
      "Stopped: whoever set it up is no admin any more. Edit and save it to take it over.",
      "text-tt-bad",
    ];
  if (webhook.stopped === "ADDRESS_UNREADABLE")
    return [
      "Stopped: the server’s key changed. Edit it and enter the address again.",
      "text-tt-bad",
    ];
  if (webhook.paused) return ["Paused", "text-tt-warn"];
  if (!webhook.lastAt) return ["Nothing sent yet", "text-tt-muted"];
  return webhook.lastResult === "FAILED"
    ? [`Couldn’t be sent ${when(webhook.lastAt)}`, "text-tt-bad"]
    : [`Last sent ${when(webhook.lastAt)}`, "text-tt-good"];
}

export function WebhookRow({
  api,
  webhook,
  onEdit,
  onChanged,
}: {
  api: WebhookApi;
  webhook: Webhook;
  onEdit: () => void;
  onChanged: () => Promise<unknown>;
}) {
  const { id, name, host, form, events, paused } = webhook;
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [busy, run] = useBusy();
  const [state, color] = stateOf(webhook);
  const change = (work: () => Promise<unknown>) =>
    run(() => work().then(onChanged));

  const test = () =>
    change(async () => {
      const { result, reason } = await api.test(id);
      if (result === "SENT") toast("The test has arrived");
      else toast(reason ?? "The test didn’t arrive", { kind: "error" });
    });

  return (
    <li className="border-b border-tt-line px-4 py-3 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-56!">
          <div className="truncate font-semibold">{name}</div>
          <div className="truncate text-xs text-tt-muted">
            {form === "CHAT" ? "Chat" : "JSON"} to {host} ·{" "}
            {events.length === EVENTS.length
              ? "everything"
              : `${events.length} of ${EVENTS.length} kinds of news`}
          </div>
          <div className={`mt-0.5 text-xs ${color}`}>{state}</div>
        </div>
        <button
          type="button"
          className="tt-btn-ghost"
          disabled={busy || webhook.stopped === "ADDRESS_UNREADABLE"}
          onClick={test}
        >
          <Send size={15} /> Send a test
        </button>
        <Popover
          label={`More for ${name}`}
          className="tt-icon-btn"
          trigger={<MoreVertical size={16} />}
        >
          {(close) => {
            const item = (work: () => void) => () => {
              close();
              work();
            };
            return (
              <div className="flex w-48 flex-col">
                <MenuItem onPick={item(onEdit)}>
                  <Pencil size={16} /> Edit
                </MenuItem>
                <MenuItem
                  onPick={item(() => change(() => api.pause(id, !paused)))}
                >
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                  {paused ? "Go on" : "Pause"}
                </MenuItem>
                <MenuItem onPick={item(() => setOpen((shown) => !shown))}>
                  <History size={16} /> {open ? "Hide" : "Show"} what was sent
                </MenuItem>
                <MenuItem danger onPick={item(() => setRemoving(true))}>
                  <Trash2 size={16} /> Remove
                </MenuItem>
              </div>
            );
          }}
        </Popover>
      </div>
      {open && <Deliveries api={api} webhook={webhook} />}
      {removing && (
        <Confirm
          title={`Remove ${name}?`}
          action="Remove"
          onConfirm={() => change(() => api.remove(id))}
          onClose={() => setRemoving(false)}
        >
          {host} gets no more news from here. To have it back you need the
          address again.
        </Confirm>
      )}
    </li>
  );
}

/** What a delivery told, as its list says it. */
const TOLD: Record<string, string> = {
  TIMER_STARTED: "Timer started",
  TIMER_STOPPED: "Timer stopped",
  ENTRY_ADDED: "Time added",
  ENTRY_CHANGED: "Entry changed",
  ENTRY_DELETED: "Entry deleted",
  SETUP_CHANGED: "Setup changed",
  test: "Test",
  left_out: "Some news was left out",
};
const RESULTS = { SENT: "Sent", FAILED: "Failed", WAITING: "Tries again" };

function Deliveries({ api, webhook }: { api: WebhookApi; webhook: Webhook }) {
  const [sent, setSent] = useState<Delivery[]>();
  const { id, lastAt } = webhook;
  useEffect(() => {
    let current = true;
    void api.deliveries(id).then((all) => {
      if (current) setSent(all);
    });
    return () => {
      current = false;
    };
  }, [api, id, lastAt]);
  if (!sent) return <p className="mt-3 text-xs text-tt-muted">Loading…</p>;
  if (sent.length === 0)
    return <p className="mt-3 text-xs text-tt-muted">Nothing was sent yet.</p>;
  return (
    <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-tt-line">
      <table className="tt-table text-xs!">
        <tbody>
          {sent.map(({ id: key, at, event, about, result, reason }) => (
            <tr key={key}>
              <td className="whitespace-nowrap text-tt-muted">{when(at)}</td>
              <td className="min-w-40">
                {TOLD[event] ?? event}
                {about && <span className="block text-tt-muted">{about}</span>}
              </td>
              <td className={result === "FAILED" ? "text-tt-bad" : ""}>
                {RESULTS[result]}
                {reason && (
                  <span className="block text-tt-muted">{reason}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
