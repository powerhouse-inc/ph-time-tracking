import { useAttachmentPreview } from "@powerhousedao/reactor-browser";
import { Link2, Paperclip, X } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { contentApi } from "../../lib/api.js";
import {
  formatBytes,
  useItemFiles,
  type AttachmentRef,
} from "../../lib/attachments.js";
import { useAuth } from "../../lib/auth.js";
import {
  CONTENT_CHANNELS,
  CONTENT_FORMATS,
  canPublish,
  fromDateInput,
  nextStages,
  shortDate,
  stageMeta,
  toDateInput,
} from "../../lib/content.js";
import { webAddress } from "../../lib/format.js";
import { toast } from "../../lib/toast.js";
import type {
  ContentAssetLink,
  ContentDoc,
  ContentFormat,
} from "../../lib/types.js";
import { Field, SavedField, StatusChip } from "../fields.js";
import { Panel } from "../panel.js";

const NOT_A_LINK = "A link starts with https://";

export function ContentItemDetail({
  item,
  owners,
  onClose,
}: {
  item: ContentDoc;
  owners: string[];
  onClose: () => void;
}) {
  const dropped = item.status === "KILLED";
  return (
    <Panel
      title={item.title || "Untitled"}
      subtitle={
        <StatusChip
          label={
            item.status === "ACTIVE"
              ? stageMeta(item.currentStage).label
              : dropped
                ? "Dropped"
                : "Parked"
          }
          color={
            item.status === "ACTIVE"
              ? stageMeta(item.currentStage).color
              : "var(--color-ops-warn)"
          }
        />
      }
      onClose={onClose}
    >
      <Stage item={item} />
      <Details item={item} owners={owners} />
      <Assets item={item} />
      {item.history.length > 0 && <History item={item} />}
    </Panel>
  );
}

/** Where the item is, and where it can go from here. */
function Stage({ item }: { item: ContentDoc }) {
  const { user } = useAuth();
  const actor = user?.name ?? null;
  const [url, setUrl] = useState(item.publishedUrl ?? "");
  const [day, setDay] = useState(toDateInput(item.targetDate));
  const [reason, setReason] = useState("");
  const [stopping, setStopping] = useState(false);
  const [busy, setBusy] = useState(false);
  const during = (work: Promise<unknown>) => {
    setBusy(true);
    void work.finally(() => setBusy(false));
  };

  if (item.status !== "ACTIVE")
    return (
      <section className="flex flex-col items-start gap-3">
        <p>
          {item.status === "KILLED" ? "Dropped" : "Parked"}
          {item.dispositionReason && `: ${item.dispositionReason}`}
        </p>
        {item.status === "PARKED" && (
          <button
            type="button"
            className="ops-btn-primary"
            disabled={busy}
            onClick={() => during(contentApi.resume(item.id, actor))}
          >
            Pick it up again
          </button>
        )}
      </section>
    );

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {nextStages(item.currentStage).map((stage, i) => (
          <button
            key={stage}
            type="button"
            className={i === 0 ? "ops-btn-primary" : "ops-btn-ghost"}
            disabled={busy}
            onClick={() =>
              during(contentApi.advanceStage(item.id, stage, { actor }))
            }
          >
            Move to {stageMeta(stage).label}
          </button>
        ))}
        {!stopping && (
          <button
            type="button"
            className="ops-btn text-ops-mist-300"
            onClick={() => setStopping(true)}
          >
            Stop it
          </button>
        )}
      </div>
      {canPublish(item) && (
        <form
          className="grid grid-cols-[minmax(0,1fr)_9.5rem] items-end gap-2"
          onSubmit={(event: SubmitEvent) => {
            event.preventDefault();
            const date = fromDateInput(day);
            const address = webAddress(url);
            if (!address) return toast(NOT_A_LINK, "error");
            if (date)
              during(contentApi.publish(item.id, address, date, { actor }));
          }}
        >
          <Field label="Where it was published">
            <input
              required
              type="url"
              className="ops-input w-full"
              placeholder="https://"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </Field>
          <Field label="On">
            <input
              required
              type="date"
              className="ops-input w-full"
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </Field>
          <button
            type="submit"
            className="ops-btn-primary col-span-2 justify-self-start"
            disabled={busy}
          >
            Mark as published
          </button>
        </form>
      )}
      {stopping && (
        <div className="flex flex-col gap-2">
          <Field label="Why does it stop?">
            <input
              autoFocus
              className="ops-input"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="ops-btn-ghost"
              disabled={busy || !reason.trim()}
              onClick={() =>
                during(contentApi.park(item.id, reason.trim(), actor))
              }
            >
              Park it for later
            </button>
            <button
              type="button"
              className="ops-btn text-ops-bad"
              title="A dropped item can’t be picked up again"
              disabled={busy || !reason.trim()}
              onClick={() =>
                during(contentApi.kill(item.id, reason.trim(), actor))
              }
            >
              Drop it for good
            </button>
            <button
              type="button"
              className="ops-btn"
              onClick={() => setStopping(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function Details({ item, owners }: { item: ContentDoc; owners: string[] }) {
  return (
    <section className="flex flex-col gap-4">
      <SavedField
        label="Title"
        value={item.title}
        required
        onSave={(title) => contentApi.setTitle(item.id, title)}
      />
      <SavedField
        label="What it is about"
        multiline
        value={item.brief ?? ""}
        onSave={(brief) => contentApi.setBrief(item.id, brief || null)}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Format">
          <select
            className="ops-input"
            value={item.format}
            onChange={(e) =>
              void contentApi.setFormat(
                item.id,
                e.target.value as ContentFormat,
              )
            }
          >
            {CONTENT_FORMATS.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </select>
        </Field>
        <SavedField
          label="Owner"
          value={item.owner ?? ""}
          suggestions={owners}
          required
          onSave={(owner) => contentApi.assignOwner(item.id, owner)}
        />
        <SavedField
          label="Planned for"
          type="date"
          value={toDateInput(item.targetDate)}
          onSave={(day) =>
            contentApi.setTargetDate(item.id, fromDateInput(day))
          }
        />
        <SavedField
          label="Campaign"
          value={item.campaignName ?? ""}
          onSave={(name) =>
            contentApi.setCampaign(item.id, item.campaignId, name || null)
          }
        />
      </div>
      <SavedField
        label="Link to the draft"
        type="url"
        placeholder="https://"
        value={item.draftUrl ?? ""}
        hint={
          webAddress(item.draftUrl) && (
            <a
              className="ops-link"
              href={webAddress(item.draftUrl)}
              target="_blank"
              rel="noreferrer"
            >
              Open the draft
            </a>
          )
        }
        onSave={(url) => {
          if (url && !webAddress(url)) return toast(NOT_A_LINK, "error");
          return contentApi.setDraftUrl(item.id, url || null);
        }}
      />
      {webAddress(item.publishedUrl) && (
        <p>
          Published {shortDate(item.publishedDate)}:{" "}
          <a
            className="ops-link break-all"
            href={webAddress(item.publishedUrl)}
            target="_blank"
            rel="noreferrer"
          >
            {item.publishedUrl}
          </a>
        </p>
      )}
      <div role="group" aria-label="Channels" className="flex flex-col gap-1.5">
        <span className="ops-label">Channels</span>
        <div className="flex flex-wrap gap-1.5">
          {CONTENT_CHANNELS.map((channel) => {
            const on = item.channels.includes(channel.key);
            return (
              <button
                key={channel.key}
                type="button"
                aria-pressed={on}
                className={`ops-chip min-h-7 border ${
                  on
                    ? "border-ops-mist-300 bg-ops-ink-700 font-semibold text-ops-mist-100"
                    : "border-ops-ink-600 text-ops-mist-300 hover:border-ops-ink-500!"
                }`}
                onClick={() =>
                  void contentApi.setChannels(
                    item.id,
                    on
                      ? item.channels.filter((c) => c !== channel.key)
                      : [...item.channels, channel.key],
                  )
                }
              >
                {channel.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Assets({ item }: { item: ContentDoc }) {
  const files = useItemFiles(item.id);
  const picker = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section>
      <h3 className="ops-label mb-2">Files and links</h3>
      {item.assetLinks.length > 0 && (
        <ul className="mb-3 flex flex-col divide-y divide-ops-ink-600 rounded-lg border border-ops-ink-600">
          {item.assetLinks.map((asset) => (
            <Asset
              key={asset.id}
              itemId={item.id}
              asset={asset}
              onSave={files.save}
            />
          ))}
        </ul>
      )}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const address = webAddress(url);
          if (!address) return toast(NOT_A_LINK, "error");
          setBusy(true);
          void contentApi
            .addAssetLink(item.id, { url: address })
            .then(() => setUrl(""))
            .finally(() => setBusy(false));
        }}
      >
        <input
          type="url"
          required
          className="ops-input min-w-0 flex-1 basis-40"
          aria-label="A link to add"
          placeholder="https://"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit" className="ops-btn-ghost" disabled={busy}>
          Add link
        </button>
        {files.available && (
          <button
            type="button"
            className="ops-btn-ghost"
            disabled={files.busy}
            onClick={() => picker.current?.click()}
          >
            {files.busy ? "Uploading…" : "Add file"}
          </button>
        )}
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            const picked = [...(e.target.files ?? [])];
            e.target.value = "";
            files.add(picked).catch((error: unknown) => {
              toast(
                error instanceof Error ? error.message : "The upload failed.",
                "error",
              );
            });
          }}
        />
      </form>
    </section>
  );
}

function Asset({
  itemId,
  asset,
  onSave,
}: {
  itemId: string;
  asset: ContentAssetLink;
  onSave: (ref: AttachmentRef, fileName: string) => unknown;
}) {
  const ref = asset.attachmentRef as AttachmentRef | null;
  const picture = !!ref && !!asset.mimeType?.startsWith("image/");
  const { url } = useAttachmentPreview({
    documentId: itemId,
    ref: picture ? ref : null,
  });
  const name = asset.label || asset.fileName || asset.url || "Without a name";
  const Icon = ref ? Paperclip : Link2;
  return (
    <li className="flex items-center gap-3 py-1.5 pr-1 pl-2">
      {url ? (
        <img src={url} alt="" className="size-9 rounded object-cover" />
      ) : (
        <span className="grid size-9 place-items-center rounded bg-ops-ink-700">
          <Icon size={16} aria-hidden />
        </span>
      )}
      <span className="min-w-0 flex-1">
        {ref ? (
          <button
            type="button"
            className="ops-link block max-w-full truncate text-left"
            onClick={() => void onSave(ref, asset.fileName ?? name)}
          >
            {name}
          </button>
        ) : (
          <a
            className="ops-link block truncate"
            href={webAddress(asset.url)}
            target="_blank"
            rel="noreferrer"
          >
            {name}
          </a>
        )}
        {ref && (
          <span className="block text-xs text-ops-mist-300">
            {formatBytes(asset.sizeBytes)}
          </span>
        )}
      </span>
      <button
        type="button"
        className="ops-icon-btn"
        aria-label={`Remove ${name}`}
        onClick={() => void contentApi.removeAssetLink(itemId, asset.id)}
      >
        <X size={16} />
      </button>
    </li>
  );
}

function History({ item }: { item: ContentDoc }) {
  return (
    <section>
      <h3 className="ops-label mb-2">What happened</h3>
      <ul className="flex flex-col gap-2.5">
        {[...item.history]
          .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
          .map((event) => (
            <li key={event.id}>
              <div className="text-ops-mist-100">
                {event.fromStage
                  ? `${stageMeta(event.fromStage).label} to ${stageMeta(event.toStage).label}`
                  : stageMeta(event.toStage).label}
                {event.note && `: ${event.note}`}
              </div>
              <div className="text-xs text-ops-mist-300">
                {event.actor && `${event.actor} · `}
                {new Date(event.timestamp).toLocaleString([], {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </div>
            </li>
          ))}
      </ul>
    </section>
  );
}
