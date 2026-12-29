import { Archive, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { AddMember, RoleSelect } from "../components/add-member.js";
import { Avatar } from "../components/avatar.js";
import {
  ArchivedSwitch,
  InlineText,
  hasWords,
  PageHeader,
  SearchField,
} from "../components/ui.js";
import { sameAddress } from "../lib/address.js";
import { workspaceApi } from "../lib/api.js";
import { groupsOf } from "../lib/report.js";
import { useMe, useRows, useWorkspace } from "../lib/space.js";
import { formatDuration, startOfWeek } from "../lib/time.js";
import { toast } from "../lib/toast.js";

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
                      <span className="flex min-w-44 items-center gap-1">
                        <Avatar
                          name={member.name}
                          address={member.address ?? null}
                        />
                        {member.renownName === null ? (
                          <InlineText
                            className="font-medium"
                            label={`Name of ${member.name}`}
                            value={member.name}
                            required
                            onSave={(name) =>
                              workspaceApi.updateMember(id, member.id, { name })
                            }
                          />
                        ) : (
                          // As far in as the names in a field.
                          <span className="px-2.25 font-medium">
                            {member.name}
                          </span>
                        )}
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
                          void workspaceApi.setRole(id, member.id, role)
                        }
                      />
                    </td>
                    <td className="px-2! py-1.5!">
                      <span className="font-mono text-xs whitespace-nowrap select-text">
                        {member.address ?? "–"}
                      </span>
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
                          void workspaceApi.updateMember(id, member.id, {
                            status: isArchived ? "ACTIVE" : "ARCHIVED",
                          })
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
        Names and pictures come from Renown. You can enter a name when Renown
        has none. Admins run the team and can correct everybody’s time. Managers
        and billing see everybody’s time and set up projects. Members see their
        own. Whether someone can open this space at all is set in the space’s
        own access settings.
      </p>
    </>
  );
}
