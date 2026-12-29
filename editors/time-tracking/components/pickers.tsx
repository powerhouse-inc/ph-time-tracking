/** What an entry can be given: a project, tags, and whether it is billable. */
import { DollarSign, FolderPlus, Tag } from "lucide-react";
import { useState } from "react";
import { workspaceApi, type Details } from "../lib/api.js";
import { nextColor } from "../lib/colors.js";
import { tagsIn } from "../lib/entries.js";
import {
  useProjectOf,
  useReadable,
  useRights,
  useWorkspace,
} from "../lib/space.js";
import { OptionList, type Option } from "./option-list.js";
import { Popover } from "./popover.js";
import { Dot, ProjectName } from "./ui.js";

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
  const { clients } = useWorkspace();
  const chosen = useProjectOf()({ projectId: value });
  const client = clients.find((c) => c.id === chosen?.clientId);
  return (
    <Popover
      label={chosen ? `Project: ${chosen.name}` : "Add a project"}
      className={`tt-pick ${className}`}
      trigger={
        chosen ? (
          <>
            <Dot color={chosen.color} />
            <ProjectName {...chosen} />
            {client && (
              <span className="hidden truncate lg:inline!">
                · {client.name}
              </span>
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
        <ProjectOptions
          value={value}
          onPick={(patch) => {
            close();
            onPick(patch);
          }}
        />
      )}
    </Popover>
  );
}

function ProjectOptions({
  value,
  onPick,
}: {
  value: string | null | undefined;
  onPick: (patch: Partial<Details>) => void;
}) {
  const { id, projects, clients } = useWorkspace();
  const { manages } = useRights();
  const options: Option[] = [
    ...(value ? [{ key: "", name: "No project" }] : []),
    ...projects
      .filter((p) => p.status === "ACTIVE")
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((p) => ({
        key: p.id,
        name: p.name,
        color: p.color,
        hint: clients.find((c) => c.id === p.clientId)?.name,
      })),
  ];
  const create = async (name: string) => {
    const projectId = await workspaceApi.addProject(id, {
      name,
      color: nextColor(projects),
      billable: true,
      clientId: null,
      hourlyRate: null,
      estimatedHours: null,
    });
    onPick({ projectId, billable: true });
  };
  return (
    <OptionList
      label="Find a project"
      options={options}
      chosen={value ? [value] : []}
      onPick={(key) => {
        const picked = projects.find((p) => p.id === key);
        onPick(
          picked
            ? { projectId: picked.id, billable: picked.billable }
            : { projectId: null },
        );
      }}
      onCreate={manages ? (name) => void create(name) : undefined}
    />
  );
}

export function TagPicker({
  value,
  onPick,
}: {
  value: readonly string[];
  onPick: (tags: string[]) => void;
}) {
  // Kept here while the list is open, so several clicks make one change.
  const [draft, setDraft] = useState<readonly string[]>(value);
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
      {() => <TagOptions chosen={draft} onChange={setDraft} />}
    </Popover>
  );
}

function TagOptions({
  chosen,
  onChange,
}: {
  chosen: readonly string[];
  onChange: (tags: readonly string[]) => void;
}) {
  const known = new Set([...tagsIn(useReadable()), ...chosen]);
  return (
    <OptionList
      label="Find or add a tag"
      options={[...known].map((tag) => ({ key: tag, name: tag }))}
      chosen={chosen}
      onPick={(tag) =>
        onChange(
          chosen.includes(tag)
            ? chosen.filter((t) => t !== tag)
            : [...chosen, tag],
        )
      }
      onCreate={(tag) => onChange([...chosen, tag])}
    />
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
