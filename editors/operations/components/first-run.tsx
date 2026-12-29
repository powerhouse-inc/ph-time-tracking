import { RenownAuthButton } from "@powerhousedao/reactor-browser";
import { useState, type SubmitEvent } from "react";
import { Notice } from "../data/access-gate.js";
import { useDriveWritable } from "../data/drive-data.js";
import { setUpWorkspace } from "../lib/api.js";
import { useAuth } from "../lib/auth.js";

/** A drive without a workspace yet: it asks for two names and makes the person its admin. */
export function FirstRun() {
  const { user } = useAuth();
  const writable = useDriveWritable();
  const [name, setName] = useState("");
  const [own, setOwn] = useState(
    user && !user.name.startsWith("0x") ? user.name : "",
  );
  const [busy, setBusy] = useState(false);

  if (!user)
    return (
      <Notice title="Sign in to set up this space">
        <p>Hours, projects and rights belong to a person.</p>
        <RenownAuthButton />
      </Notice>
    );
  if (!writable)
    return (
      <Notice title="This space isn’t set up yet">
        <p>Someone who may change it has to open it first.</p>
      </Notice>
    );

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    setBusy(true);
    void setUpWorkspace(name.trim(), {
      name: own.trim(),
      address: user.address,
    }).finally(() => setBusy(false));
  };
  return (
    <Notice title="Set up your space">
      <p>
        Hours, projects, sales and billing for one team, in one place. You start
        as its admin; you can add the others under Members.
      </p>
      <form onSubmit={submit} className="flex w-full flex-col gap-3 text-left">
        <label className="flex flex-col gap-1.5">
          <span className="ops-label">Name of the team or company</span>
          <input
            autoFocus
            required
            className="ops-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="ops-label">Your name</span>
          <input
            required
            className="ops-input"
            value={own}
            onChange={(e) => setOwn(e.target.value)}
          />
        </label>
        <button
          type="submit"
          className="ops-btn-primary mt-1"
          disabled={busy || !name.trim() || !own.trim()}
        >
          {busy ? "Setting up…" : "Create the space"}
        </button>
      </form>
    </Notice>
  );
}
