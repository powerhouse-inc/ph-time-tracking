import type { Role } from "document-models/timetracking-workspace";
import { useEffect, useState, type SubmitEvent } from "react";
import { newAddress } from "../lib/address.js";
import { workspaceApi } from "../lib/api.js";
import { ROLE_NAMES } from "../lib/roles.js";
import { useWorkspace } from "../lib/space.js";
import { useBusy } from "../lib/use-busy.js";
import { emptied } from "../lib/use-draft.js";
import { useProfileName } from "../lib/use-profiles.js";
import { Avatar } from "./avatar.js";

export function RoleSelect({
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

type Draft = { address: string; name: string; role: Role };
const empty: Draft = { address: "", name: "", role: "MEMBER" };

export function AddMember() {
  const { id, members } = useWorkspace();
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, run] = useBusy();
  const { address, problem } = newAddress(draft.address, members);
  const renown = useProfileName(address);
  const [timedOut, setTimedOut] = useState<string>();
  useEffect(() => {
    if (!address || renown !== undefined) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      clearTimeout(timer);
      if (!document.hidden)
        timer = setTimeout(() => setTimedOut(address), 4000);
    };
    wait();
    document.addEventListener("visibilitychange", wait);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
    };
  }, [address, renown]);
  const waiting = renown === undefined && timedOut !== address;
  const name = renown ?? (waiting ? "" : draft.name.trim());

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (busy || !address || !name) return;
    run(async () => {
      await workspaceApi.addMember(id, {
        name,
        address,
        role: draft.role,
        weeklyHours: null,
      });
      setDraft(emptied(draft, empty));
    });
  };

  return (
    <form
      onSubmit={add}
      className="tt-card mb-4 flex flex-wrap items-start gap-2 p-3"
    >
      <div className="flex min-w-0 flex-[2] basis-60! flex-col gap-1">
        <input
          className="tt-input w-full"
          aria-label="Wallet address"
          aria-invalid={!!problem && !busy}
          placeholder="Wallet address: 0x…"
          required
          value={draft.address}
          onChange={(e) => {
            setDraft({ ...draft, address: e.target.value, name: "" });
            setTimedOut(undefined);
          }}
        />
        {problem && !busy && (
          <span className="text-xs text-tt-bad">{problem}</span>
        )}
      </div>
      {address && (
        <div
          className="flex min-w-0 flex-1 basis-40! flex-col gap-1"
          aria-live="polite"
        >
          {waiting ? (
            <span className="py-2 text-xs text-tt-muted">Checking Renown…</span>
          ) : renown ? (
            <span className="flex items-center gap-2 py-1 font-medium">
              <Avatar name={renown} address={address} />
              {renown}
            </span>
          ) : (
            <>
              <input
                required
                className="tt-input w-full"
                aria-label="Name"
                placeholder="Name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
              <span className="text-xs text-tt-muted">
                {renown === null
                  ? "Renown has no name for them."
                  : "Renown hasn’t answered."}
              </span>
            </>
          )}
        </div>
      )}
      <RoleSelect
        className="tt-input"
        label="Role"
        value={draft.role}
        onPick={(role) => setDraft({ ...draft, role })}
      />
      <button
        type="submit"
        className="tt-btn-primary"
        disabled={busy || !address || !name}
      >
        Add
      </button>
    </form>
  );
}
