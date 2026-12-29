import { useState, type SubmitEvent } from "react";
import { useBusy } from "../lib/use-busy.js";
import {
  EVENTS,
  type Webhook,
  type WebhookApi,
  type WebhookEvent,
  type WebhookForm,
} from "../lib/webhooks.js";
import { Modal } from "./modal.js";
import { Segments } from "./ui.js";

const FORMS = [
  ["CHAT", "A message for a chat"],
  ["JSON", "Data for a program"],
] as const;

/** Adds a webhook, or changes one. */
export function WebhookDialog({
  api,
  webhook,
  onSaved,
  onClose,
}: {
  api: WebhookApi;
  webhook?: Webhook;
  onSaved: () => Promise<unknown>;
  onClose: () => void;
}) {
  const [name, setName] = useState(webhook?.name ?? "");
  const [address, setAddress] = useState("");
  const [form, setForm] = useState<WebhookForm>(webhook?.form ?? "CHAT");
  const [secret, setSecret] = useState("");
  const [events, setEvents] = useState<readonly WebhookEvent[]>(
    webhook?.events ?? EVENTS.map(([event]) => event),
  );
  const [busy, run] = useBusy();
  const isWhole =
    !!name.trim() && events.length > 0 && (!!webhook || !!address.trim());

  const save = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || !isWhole) return;
    const values = {
      name,
      form,
      events: [...events],
      ...(address.trim() && { address }),
      ...(form === "JSON" && secret && { secret }),
    };
    run(async () => {
      await (webhook ? api.change(webhook.id, values) : api.add(values));
      await onSaved();
      onClose();
    });
  };

  return (
    <Modal
      title={webhook ? `Edit ${webhook.name}` : "New webhook"}
      onClose={onClose}
    >
      <form onSubmit={save} className="flex flex-col gap-4">
        <label className="tt-field">
          Name
          <input
            autoFocus
            className="tt-input"
            placeholder="Time in our chat"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="tt-field">
          What it sends
          <Segments
            label="What it sends"
            options={FORMS}
            value={form}
            onPick={setForm}
          />
        </div>
        <label className="tt-field">
          Address
          <input
            className="tt-input"
            type="url"
            autoComplete="off"
            placeholder={
              webhook ? `Leave empty to keep ${webhook.host}` : "https://…"
            }
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <span className="font-normal">
            {form === "CHAT"
              ? "Power Chat, Slack and Discord give you one in a channel’s settings."
              : "It gets a POST with JSON for each piece of news."}{" "}
            It is kept encrypted, and only its host is shown again.
          </span>
        </label>
        {form === "JSON" && (
          <label className="tt-field">
            Secret (optional)
            <input
              className="tt-input"
              type="password"
              autoComplete="new-password"
              placeholder={
                webhook?.hasSecret
                  ? "Leave empty to keep the one it has"
                  : "8 characters or more"
              }
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
            />
            <span className="font-normal">
              Signs each message, so the program knows that it is from here.
            </span>
          </label>
        )}
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1.5 text-xs font-medium text-tt-muted">
            Tell about
          </legend>
          {EVENTS.map(([event, label]) => (
            <label key={event} className="flex min-h-7 items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-tt-accent"
                checked={events.includes(event)}
                onChange={(e) =>
                  setEvents((all) =>
                    e.target.checked
                      ? [...all, event]
                      : all.filter((one) => one !== event),
                  )
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        <div className="flex justify-end gap-2">
          <button type="button" className="tt-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="tt-btn-primary"
            disabled={busy || !isWhole}
          >
            {webhook ? "Save" : "Add webhook"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
