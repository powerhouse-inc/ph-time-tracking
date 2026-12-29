import { useUser } from "@powerhousedao/reactor-browser";
import { useMemo } from "react";
import { sameAddress } from "./address.js";
import { useWorkspace } from "./hooks.js";

export interface Identity {
  /** In lower case, as every comparison with a member's or an owner's needs it. */
  address: string;
  name: string;
}

/** The person signed in to Connect, under the name the workspace knows them by. */
export function useAuth(): { user: Identity | null } {
  const signedIn = useUser();
  const { data: workspace } = useWorkspace();
  const address = signedIn?.address.toLowerCase();
  const member = workspace?.members.find((m) =>
    sameAddress(m.address, address),
  );
  const name =
    member?.name ??
    signedIn?.ens?.name ??
    signedIn?.profile?.username ??
    (address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "");
  return useMemo(
    () => ({ user: address ? { address, name } : null }),
    [address, name],
  );
}
