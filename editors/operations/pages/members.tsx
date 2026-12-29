import { useState, type SubmitEvent } from "react";
import { ArchiveToggle } from "../components/archive-toggle.js";
import { Avatar, InlineText, PageHeader } from "../components/ui.js";
import { sameAddress } from "../lib/address.js";
import { workspaceApi } from "../lib/api.js";
import { useAuth } from "../lib/auth.js";
import { useWorkspace } from "../lib/hooks.js";
import { toast } from "../lib/toast.js";
import { ROLE_NAMES, type Role } from "../lib/types.js";

const ROLES = Object.keys(ROLE_NAMES) as Role[];
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const NOT_AN_ADDRESS = "A wallet address is 0x and 40 letters or digits.";
const COLUMNS =
  "grid min-w-[44rem] grid-cols-[minmax(11rem,1fr)_8rem_minmax(14rem,1.4fr)_5rem] items-center gap-3 px-4";

export default function MembersPage() {
  const { data: workspace } = useWorkspace();
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");
  const [busy, setBusy] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  if (!workspace) return null;
  const { id, members } = workspace;
  const archived = members.filter((m) => m.status === "ARCHIVED").length;
  const wrong = address.trim() !== "" && !ADDRESS.test(address.trim());
  const lastAdmin = (localId: string) =>
    !members.some(
      (m) =>
        m.localId !== localId &&
        m.role === "ADMIN" &&
        m.status !== "ARCHIVED" &&
        m.address,
    );

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (!name.trim() || wrong || busy) return;
    setBusy(true);
    void workspaceApi
      .addMember(id, {
        name: name.trim(),
        address: address.trim().toLowerCase() || null,
        role,
      })
      .then(() => {
        setName("");
        setAddress("");
        setRole("MEMBER");
      })
      .finally(() => setBusy(false));
  };

  return (
    <>
      <PageHeader
        title="Members"
        subtitle="Who works here, and which pages they see. Whether someone can open this space at all is set in the space’s own access settings."
      />
      <form
        onSubmit={add}
        className="ops-card mb-4 flex flex-wrap items-start gap-3 p-3"
      >
        <input
          className="ops-input min-w-0 flex-1 basis-40"
          aria-label="Name"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="flex min-w-0 flex-[2] basis-72 flex-col gap-1">
          <input
            className="ops-input w-full"
            aria-label="Wallet address"
            aria-invalid={wrong}
            placeholder="Wallet address: 0x…"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          {wrong && (
            <span className="text-xs text-ops-bad">{NOT_AN_ADDRESS}</span>
          )}
        </div>
        <select
          className="ops-input"
          aria-label="Role"
          value={role}
          onChange={(e) => setRole(e.target.value as Role)}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_NAMES[r]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="ops-btn-primary"
          disabled={busy || wrong || !name.trim()}
        >
          Add member
        </button>
      </form>

      <div className="ops-card overflow-x-auto">
        <div
          className={`${COLUMNS} border-b border-ops-ink-600 py-2 text-xs text-ops-mist-300`}
        >
          <span>Name</span>
          <span>Role</span>
          <span>Wallet address</span>
          <span />
        </div>
        {members
          .filter((m) => showArchived || m.status !== "ARCHIVED")
          .map((m) => (
            <div
              key={m.localId}
              className={`${COLUMNS} border-b border-ops-ink-600/50 py-2 last:border-0!`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar seed={m.name} />
                <InlineText
                  className="min-w-0 flex-1"
                  label={`Name of ${m.name}`}
                  value={m.name}
                  required
                  onSave={(v) =>
                    workspaceApi.updateMember(id, m.localId, { name: v })
                  }
                />
                {sameAddress(m.address, user?.address) && (
                  <span className="text-xs text-ops-mist-300">You</span>
                )}
              </span>
              <select
                className="ops-inline"
                aria-label={`Role of ${m.name}`}
                value={m.role}
                onChange={(e) => {
                  if (m.role === "ADMIN" && lastAdmin(m.localId))
                    return toast(
                      "The space needs an admin. Give someone else that role first.",
                      "error",
                    );
                  void workspaceApi.setMemberRole(
                    id,
                    m.localId,
                    e.target.value as Role,
                  );
                }}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_NAMES[r]}
                  </option>
                ))}
              </select>
              <InlineText
                className="font-mono text-xs"
                label={`Wallet address of ${m.name}`}
                placeholder="Without one, their hours have no name"
                value={m.address ?? ""}
                onSave={(v) => {
                  if (v && !ADDRESS.test(v))
                    return toast(NOT_AN_ADDRESS, "error");
                  return workspaceApi.updateMember(id, m.localId, {
                    address: v.toLowerCase() || null,
                  });
                }}
              />
              <ArchiveToggle
                name={m.name}
                status={m.status}
                onChange={async (status) => {
                  if (
                    status === "ARCHIVED" &&
                    m.role === "ADMIN" &&
                    lastAdmin(m.localId)
                  )
                    return toast(
                      "The space needs an admin. Give someone else that role first.",
                      "error",
                    );
                  await workspaceApi.updateMember(id, m.localId, { status });
                }}
              />
            </div>
          ))}
      </div>
      {archived > 0 && (
        <button
          type="button"
          className="ops-link mt-3 text-sm"
          onClick={() => setShowArchived((s) => !s)}
        >
          {showArchived ? "Hide" : "Show"} {archived} archived
        </button>
      )}
    </>
  );
}
