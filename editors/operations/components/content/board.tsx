import { Plus } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { contentApi, createContentItem } from "../../lib/api.js";
import { useAuth } from "../../lib/auth.js";
import {
  CONTENT_CHANNELS,
  CONTENT_STAGES,
  channelLabel,
  formatLabel,
  shortDate,
} from "../../lib/content.js";
import { plural } from "../../lib/format.js";
import { useContentItems, useWorkspace } from "../../lib/hooks.js";
import type { ContentChannel, ContentDoc } from "../../lib/types.js";
import { Field } from "../fields.js";
import { Modal } from "../modal.js";
import { PageHeader } from "../ui.js";
import { ContentItemDetail } from "./item-detail.js";

/** Posts, articles and videos, from an idea to published. */
export function ContentBoard() {
  const { data: items } = useContentItems();
  const { data: workspace } = useWorkspace();
  const [openId, setOpenId] = useState<string>();
  const [adding, setAdding] = useState(false);
  const [owner, setOwner] = useState("");
  const [channel, setChannel] = useState<ContentChannel | "">("");
  const open = items.find((i) => i.id === openId);
  const owners = [
    ...new Set([
      ...(workspace?.members ?? [])
        .filter((m) => m.status !== "ARCHIVED")
        .map((m) => m.name),
      ...items.flatMap((i) => i.owner ?? []),
    ]),
  ].sort((a, b) => a.localeCompare(b));
  const shown = items.filter(
    (i) =>
      (!owner || i.owner === owner) &&
      (!channel || i.channels.includes(channel)),
  );
  const active = shown.filter((i) => i.status === "ACTIVE");
  const stopped = shown.filter((i) => i.status !== "ACTIVE");

  return (
    <>
      <PageHeader
        title="Content"
        subtitle={`${plural(active.length, "item")} on the way · ${items.filter((i) => i.publishedDate).length} published`}
        action={
          <button
            type="button"
            className="ops-btn-primary"
            onClick={() => setAdding(true)}
          >
            <Plus size={16} /> New item
          </button>
        }
      />
      {adding && (
        <AddItem
          owners={owners}
          onClose={() => setAdding(false)}
          onAdded={(id) => {
            setAdding(false);
            setOpenId(id);
          }}
        />
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          className="ops-input"
          aria-label="Show the items of"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        >
          <option value="">Everybody’s</option>
          {owners.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          className="ops-input"
          aria-label="Show the items for"
          value={channel}
          onChange={(e) => setChannel(e.target.value as ContentChannel | "")}
        >
          <option value="">All channels</option>
          {CONTENT_CHANNELS.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        {(owner || channel) && (
          <button
            type="button"
            className="ops-btn-quiet"
            onClick={() => {
              setOwner("");
              setChannel("");
            }}
          >
            Show all
          </button>
        )}
      </div>
      <div className="flex gap-3 overflow-x-auto pb-3">
        {CONTENT_STAGES.map((stage) => {
          const cards = active.filter((i) => i.currentStage === stage.key);
          return (
            <section
              key={stage.key}
              aria-label={stage.label}
              className="flex min-h-64 w-60 flex-none flex-col rounded-xl bg-ops-ink-700/60 xl:w-auto! xl:min-w-0! xl:flex-1!"
            >
              <header className="flex items-center gap-2 px-3 py-2.5">
                <span
                  className="size-2.5 flex-none rounded-full"
                  style={{ background: stage.color }}
                />
                <h2 className="font-semibold text-ops-mist-100">
                  {stage.label}
                </h2>
                <span className="text-ops-mist-300">{cards.length}</span>
              </header>
              <div className="flex flex-col gap-2 px-2 pb-2">
                {cards.map((item) => (
                  <Card
                    key={item.id}
                    item={item}
                    onOpen={() => setOpenId(item.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {stopped.length > 0 && (
        <section className="mt-4">
          <h2 className="mb-2 font-semibold text-ops-mist-100">
            Parked or dropped
          </h2>
          <div className="flex flex-wrap gap-2">
            {stopped.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setOpenId(item.id)}
                className="ops-card px-3 py-2 text-left hover:border-ops-ink-500!"
              >
                <span className="text-ops-mist-100">
                  {item.title || "Untitled"}
                </span>{" "}
                <span className="text-xs text-ops-mist-300">
                  {item.status === "KILLED" ? "Dropped" : "Parked"}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {open && (
        <ContentItemDetail
          key={open.id}
          item={open}
          owners={owners}
          onClose={() => setOpenId(undefined)}
        />
      )}
    </>
  );
}

function Card({ item, onOpen }: { item: ContentDoc; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="ops-card p-3 text-left hover:border-ops-ink-500!"
    >
      <span className="block font-semibold text-ops-mist-100">
        {item.title || "Untitled"}
      </span>
      <span className="block text-xs text-ops-mist-300">
        {[formatLabel(item.format), ...item.channels.map(channelLabel)].join(
          " · ",
        )}
      </span>
      {(item.targetDate || item.owner) && (
        <span className="mt-2 flex justify-between gap-2 text-xs text-ops-mist-300">
          <span>{item.targetDate && shortDate(item.targetDate)}</span>
          <span className="truncate">{item.owner}</span>
        </span>
      )}
    </button>
  );
}

function AddItem({
  owners,
  onAdded,
  onClose,
}: {
  owners: string[];
  onAdded: (id: string) => void;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState(user?.name ?? "");
  const [busy, setBusy] = useState(false);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    void createContentItem(title.trim())
      .then(async (id) => {
        if (owner.trim()) await contentApi.assignOwner(id, owner.trim());
        onAdded(id);
      })
      .finally(() => setBusy(false));
  };
  return (
    <Modal title="New item" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Title">
          <input
            autoFocus
            required
            className="ops-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <Field label="Owner">
          <input
            className="ops-input"
            list="ops-content-owners"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          />
        </Field>
        <datalist id="ops-content-owners">
          {owners.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <div className="flex justify-end gap-2">
          <button type="button" className="ops-btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="ops-btn-primary"
            disabled={busy || !title.trim()}
          >
            Add item
          </button>
        </div>
      </form>
    </Modal>
  );
}
