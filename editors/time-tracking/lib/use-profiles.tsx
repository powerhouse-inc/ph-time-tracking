import { useRenown, useRenownUrl } from "@powerhousedao/reactor-browser";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { isAddress } from "./address.js";
import { Profiles } from "./profiles.js";
import { readProfiles } from "./renown.js";

const Context = createContext<Profiles | undefined>(undefined);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const renown = useRenown();
  const configured = useRenownUrl();
  const base = (
    (typeof renown === "object" ? renown?.baseUrl : undefined) ?? configured
  )?.replace(/\/+$/, "");
  const profiles = useMemo(
    () =>
      base
        ? new Profiles((addresses, signal) =>
            readProfiles(base, addresses, signal),
          )
        : undefined,
    [base],
  );
  useEffect(() => {
    if (!profiles) return;
    const update = () => profiles.setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
      profiles.setVisible(false);
    };
  }, [profiles]);
  return <Context value={profiles}>{children}</Context>;
}

const empty = new Map<string, string | null>();
const nothing = () => {};

export function useNames(addresses: string[]) {
  const profiles = use(Context);
  return useSyncExternalStore(
    useCallback(
      (changed) =>
        profiles?.watch(addresses.filter(isAddress), changed) ?? nothing,
      [profiles, addresses],
    ),
    () => profiles?.names ?? empty,
  );
}

export function useProfileName(address: string | undefined) {
  const addresses = useMemo(() => (address ? [address] : []), [address]);
  const names = useNames(addresses);
  return address ? names.get(address) : null;
}

export function usePicture(wallet: string | null) {
  const address = wallet?.toLowerCase() ?? "";
  const profiles = use(Context);
  return useSyncExternalStore(
    useCallback(
      (changed) =>
        isAddress(address) && profiles
          ? profiles.watch([address], changed)
          : nothing,
      [profiles, address],
    ),
    () => profiles?.url(address),
  );
}
