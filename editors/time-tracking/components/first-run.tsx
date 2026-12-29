import { RenownAuthButton } from "@powerhousedao/reactor-browser";
import { useState, type SubmitEvent } from "react";
import { Notice } from "../data/access-gate.js";
import { useDriveWritable } from "../data/drive-data.js";
import { shortAddress } from "../lib/address.js";
import { setUpWorkspace } from "../lib/api.js";
import { useAppIcon, usePerson } from "../lib/space.js";
import { useBusy } from "../lib/use-busy.js";

/** A drive without a workspace yet: it asks for two names and makes the person its admin. */
export function FirstRun() {
  const me = usePerson();
  const writable = useDriveWritable();
  const [name, setName] = useState("");
  const [typed, setTyped] = useState<string>();
  const own =
    typed ?? (me && me.name !== shortAddress(me.address) ? me.name : "");
  const [busy, run] = useBusy();
  useAppIcon(!!me);

  if (!me)
    return (
      <Notice title="Sign in to set up this space">
        <p>Tracked time belongs to a person.</p>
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
    run(() =>
      setUpWorkspace(name.trim(), { name: own.trim(), address: me.address }),
    );
  };
  return (
    <Notice title="Set up time tracking">
      <p>
        One place for your team’s time: a timer, a calendar and reports. You
        start as its admin and can add the others under Team.
      </p>
      <form onSubmit={submit} className="flex w-full flex-col gap-3 text-left">
        <label className="tt-field">
          Name of the team or company
          <input
            autoFocus
            required
            className="tt-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="tt-field">
          Your name
          <input
            required
            className="tt-input"
            value={own}
            onChange={(e) => setTyped(e.target.value)}
          />
        </label>
        <button
          type="submit"
          className="tt-btn-primary mt-1"
          disabled={busy || !name.trim() || !own.trim()}
        >
          {busy ? "Setting up…" : "Start tracking"}
        </button>
      </form>
    </Notice>
  );
}
