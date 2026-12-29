import { Archive, RotateCcw } from "lucide-react";
import type { Member, Role } from "document-models/timetracking-workspace";
import { useMemo, useState, type SubmitEvent } from "react";
import {
  ArchivedSwitch,
  Avatar,
  InlineText,
  hasWords,
  PageHeader,
  SearchField,
} from "../components/ui.js";
import { sameAddress } from "../lib/address.js";
import { workspaceApi } from "../lib/api.js";
import { groupsOf } from "../lib/report.js";
import { isLastAdmin, ROLE_NAMES } from "../lib/roles.js";
import { useMe, useRows, useWorkspace } from "../lib/space.js";
import { formatDuration, startOfWeek } from "../lib/time.js";
import { toast } from "../lib/toast.js";
import { useBusy } from "../lib/use-busy.js";

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const NOT_AN_ADDRESS = "A wallet address is 0x and 40 letters or digits.";
const refuse = (message: string) => toast(message, { kind: "error" });

export default function TeamPage() {
  const workspace = useWorkspace();
  const { id, members } = workspace;
  const me = useMe();
  const rows = useRows();
  const [showArchived, setShowArchived] = useState(false);
  const [words, setWords] = useState("");
  const thisWeek = useMemo(() => {
    const monday = startOfWeek();
    const own = rows.filter((row) => new Date(row.start) >= monday);
    return new Map(groupsOf(own, "person").map((g) => [g.key, g.seconds]));
  }, [rows]);

  /** Runs a change, unless it would leave the space without an admin. */
  const unlessLast = (member: Member, change: () => Promise<void>) =>
    isLastAdmin(workspace, member.id)
      ? refuse("The space needs an admin. Give someone else that role first.")
      : void change();

  return (
    <>
      <PageHeader title="Team">
        {members.length > 5 && (
          <SearchField label="Find a person" value={words} onType={setWords} />
        )}
      </PageHeader>
      <AddMember />
      <div className="tt-card overflow-x-auto">
        <table className="tt-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Wallet address</th>
              <th>Hours a week</th>
              <th data-number>This week</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {members
              .filter(
                (m) =>
                  (showArchived || m.status !== "ARCHIVED") &&
                  hasWords(words, m.name, m.address ?? ""),
              )
              .map((member) => {
                const isArchived = member.status === "ARCHIVED";
                const label = `${isArchived ? "Restore" : "Archive"} ${member.name}`;
                return (
                  <tr
                    key={member.id}
                    className={isArchived ? "opacity-60" : ""}
                  >
                    <td className="py-1.5!">
                      <span className="flex min-w-44 items-center gap-2">
                        <Avatar name={member.name} />
                        <InlineText
                          className="font-medium"
                          label={`Name of ${member.name}`}
                          value={member.name}
                          required
                          onSave={(name) =>
                            workspaceApi.updateMember(id, member.id, { name })
                          }
                        />
                        {sameAddress(member.address, me?.address) && (
                          <span className="text-xs text-tt-muted">You</span>
                        )}
                      </span>
                    </td>
                    <td className="px-2! py-1.5!">
                      <RoleSelect
                        className="tt-inline min-w-28"
                        label={`Role of ${member.name}`}
                        value={member.role}
                        onPick={(role) =>
                          unlessLast(member, () =>
                            workspaceApi.setRole(id, member.id, role),
                          )
                        }
                      />
                    </td>
                    <td className="px-2! py-1.5!">
                      <InlineText
                        className="min-w-88 font-mono text-xs!"
                        label={`Wallet address of ${member.name}`}
                        placeholder="Without one, their time has no name"
                        value={member.address ?? ""}
                        onSave={(address) =>
                          address && !ADDRESS.test(address)
                            ? refuse(NOT_AN_ADDRESS)
                            : workspaceApi.updateMember(id, member.id, {
                                address: address.toLowerCase() || null,
                              })
                        }
                      />
                    </td>
                    <td className="px-2! py-1.5!">
                      <InlineText
                        className="w-20! text-right tabular-nums"
                        label={`Hours a week of ${member.name}`}
                        placeholder="–"
                        value={member.weeklyHours?.toString() ?? ""}
                        onSave={(typed) => {
                          const hours = typed ? Number(typed) : null;
                          return hours !== null && !(hours > 0 && hours <= 168)
                            ? refuse("Write the hours of a week as a number.")
                            : workspaceApi.updateMember(id, member.id, {
                                weeklyHours: hours,
                              });
                        }}
                      />
                    </td>
                    <td data-number>
                      {formatDuration(
                        thisWeek.get(member.address?.toLowerCase() ?? "") ?? 0,
                      )}
                    </td>
                    <td className="py-1!">
                      <button
                        type="button"
                        className="tt-icon-btn"
                        aria-label={label}
                        title={label}
                        onClick={() =>
                          unlessLast(member, () =>
                            workspaceApi.updateMember(id, member.id, {
                              status: isArchived ? "ACTIVE" : "ARCHIVED",
                            }),
                          )
                        }
                      >
                        {isArchived ? (
                          <RotateCcw size={16} />
                        ) : (
                          <Archive size={16} />
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      <ArchivedSwitch
        count={members.filter((m) => m.status === "ARCHIVED").length}
        shown={showArchived}
        onSwitch={() => setShowArchived((shown) => !shown)}
      />
      <p className="mt-4 max-w-2xl text-xs text-tt-muted">
        Admins run the team and can correct everybody’s time. Managers and
        billing see everybody’s time and set up projects. Members see their own.
        Whether someone can open this space at all is set in the space’s own
        access settings.
      </p>
    </>
  );
}

function RoleSelect({
  label,
  value,
  onPick,
  className,
}: {
  label: string;
  value: Role;
  onPick: (role: Role) => void;
  className: string;
}) {
  return (
    <select
      className={className}
      aria-label={label}
      value={value}
      onChange={(event) => onPick(event.target.value as Role)}
    >
      {Object.entries(ROLE_NAMES).map(([role, name]) => (
        <option key={role} value={role}>
          {name}
        </option>
      ))}
    </select>
  );
}

function AddMember() {
  const { id, members } = useWorkspace();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");
  const [busy, run] = useBusy();
  const typed = address.trim();
  const known = members.find((m) => sameAddress(m.address, typed));
  const problem =
    typed && !ADDRESS.test(typed)
      ? NOT_AN_ADDRESS
      : known && `This is the address of ${known.name}.`;

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || problem || !name.trim()) return;
    run(async () => {
      await workspaceApi.addMember(id, {
        name: name.trim(),
        address: typed.toLowerCase() || null,
        role,
        weeklyHours: null,
      });
      setName("");
      setAddress("");
      setRole("MEMBER");
    });
  };

  return (
    <form
      onSubmit={add}
      className="tt-card mb-4 flex flex-wrap items-start gap-2 p-3"
    >
      <input
        className="tt-input min-w-0 flex-1 basis-40!"
        aria-label="Name"
        placeholder="Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="flex min-w-0 flex-[2] basis-60! flex-col gap-1">
        <input
          className="tt-input w-full"
          aria-label="Wallet address"
          aria-invalid={!!problem}
          placeholder="Wallet address: 0x…"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        {problem && <span className="text-xs text-tt-bad">{problem}</span>}
      </div>
      <RoleSelect
        className="tt-input"
        label="Role"
        value={role}
        onPick={setRole}
      />
      <button
        type="submit"
        className="tt-btn-primary"
        disabled={busy || !!problem || !name.trim()}
      >
        Add
      </button>
    </form>
  );
}
