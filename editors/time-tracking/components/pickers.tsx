/** What an entry can be given: a project, tags, and whether it is billable. */
import { DollarSign, FolderPlus, Tag } from "lucide-react";
import { useState } from "react";
import { workspaceApi, type Details } from "../lib/api.js";
import { nextColor } from "../lib/colors.js";
import { tagsIn } from "../lib/entries.js";
import { useRights, useSheets, useWorkspace } from "../lib/space.js";
import { OptionList, type Option } from "./option-list.js";
import { Popover } from "./popover.js";
import { Dot } from "./ui.js";

export function ProjectPicker({
  value,
  onPick,
  className = "",
}: {
  value: string | null | undefined;
  /** Gives the project, and whether its time is billable, which the entry follows. */
  onPick: (patch: Partial<Details>) => void;
  className?: string;
}) {
  const { id, projects, clients } = useWorkspace();
  const { manages } = useRights();
  const clientName = (clientId: string | null | undefined) =>
    clients.find((c) => c.id === clientId)?.name;
  const chosen = projects.find((p) => p.id === value);
  const client = clientName(chosen?.clientId);
  const options: Option[] = [
    ...(value ? [{ key: "", name: "No project" }] : []),
    ...projects
      .filter((p) => p.status === "ACTIVE")
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => ({
        key: p.id,
        name: p.name,
        color: p.color,
        hint: clientName(p.clientId),
      })),
  ];
  return (
    <Popover
      label={chosen ? `Project: ${chosen.name}` : "Add a project"}
      className={`tt-pick ${className}`}
      trigger={
        chosen ? (
          <>
            <Dot color={chosen.color} />
            <span className="truncate font-medium text-tt-text">
              {chosen.name}
            </span>
            {client && (
              <span className="hidden truncate lg:inline!">· {client}</span>
            )}
          </>
        ) : (
          <>
            <FolderPlus size={16} className="flex-none" />
            <span className="truncate">Project</span>
          </>
        )
      }
    >
      {(close) => (
        <OptionList
          label="Find a project"
          options={options}
          chosen={value ? [value] : []}
          onPick={(key) => {
            close();
            const picked = projects.find((p) => p.id === key);
            onPick(
              picked
                ? { projectId: picked.id, billable: picked.billable }
                : { projectId: null },
            );
          }}
          onCreate={
            manages
              ? (name) => {
                  close();
                  void workspaceApi
                    .addProject(id, {
                      name,
                      color: nextColor(projects),
                      billable: true,
                      clientId: null,
                      hourlyRate: null,
                      estimatedHours: null,
                    })
                    .then((projectId) => onPick({ projectId, billable: true }));
                }
              : undefined
          }
        />
      )}
    </Popover>
  );
}

export function TagPicker({
  value,
  onPick,
}: {
  value: readonly string[];
  onPick: (tags: string[]) => void;
}) {
  const sheets = useSheets();
  // Kept here while the list is open, so several clicks make one change.
  const [draft, setDraft] = useState<readonly string[]>(value);
  const known = new Set([...tagsIn(sheets), ...draft]);
  return (
    <Popover
      label={value.length ? `Tags: ${value.join(", ")}` : "Add tags"}
      className={`tt-pick ${value.length ? "text-tt-accent!" : ""}`}
      trigger={
        <>
          <Tag size={16} className="flex-none" />
          {value.length > 0 && (
            <span className="max-w-28 truncate">{value.join(", ")}</span>
          )}
        </>
      }
      onOpen={() => setDraft(value)}
      onClose={() => {
        if ([...draft].sort().join("\n") !== [...value].sort().join("\n"))
          onPick([...draft]);
      }}
    >
      {() => (
        <OptionList
          label="Find or add a tag"
          options={[...known].map((tag) => ({ key: tag, name: tag }))}
          chosen={draft}
          onPick={(tag) =>
            setDraft((tags) =>
              tags.includes(tag)
                ? tags.filter((t) => t !== tag)
                : [...tags, tag],
            )
          }
          onCreate={(tag) => setDraft((tags) => [...tags, tag])}
        />
      )}
    </Popover>
  );
}

export function BillableToggle({
  value,
  onPick,
}: {
  value: boolean;
  onPick: (billable: boolean) => void;
}) {
  return (
    <button
      type="button"
      className={`tt-icon-btn ${value ? "text-tt-accent!" : "opacity-60"}`}
      aria-pressed={value}
      aria-label="Billable"
      title={value ? "Billable" : "Not billable"}
      onClick={() => onPick(!value)}
    >
      <DollarSign size={16} />
    </button>
  );
}

export function ClientPicker({
  value,
  onPick,
}: {
  value: string | null | undefined;
  onPick: (clientId: string | null) => void;
}) {
  const { id, clients } = useWorkspace();
  const chosen = clients.find((c) => c.id === value);
  return (
    <Popover
      label={chosen ? `Client: ${chosen.name}` : "Choose a client"}
      className="tt-input text-left"
      trigger={chosen?.name ?? "No client"}
    >
      {(close) => (
        <OptionList
          label="Find or add a client"
          options={[
            ...(value ? [{ key: "", name: "No client" }] : []),
            ...clients
              .filter((c) => c.status === "ACTIVE")
              .map((c) => ({ key: c.id, name: c.name })),
          ]}
          chosen={value ? [value] : []}
          onPick={(key) => {
            close();
            onPick(key || null);
          }}
          onCreate={(name) => {
            close();
            void workspaceApi.addClient(id, name).then(onPick);
          }}
        />
      )}
    </Popover>
  );
}
