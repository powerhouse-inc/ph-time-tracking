import {
  RenownAuthButton,
  useSwitchboards,
  useUser,
} from "@powerhousedao/reactor-browser";
import { useEffect, useState, type ReactNode } from "react";
import { probeDrive } from "./access-api.js";
import { gateVerdict, type Verdict } from "./access.js";
import { homeOf } from "./drive-home.js";

/**
 * Says why the space won't open instead of showing an empty app: signed out,
 * it offers sign-in; signed in without access, it shows the address an admin
 * needs to add. The app loads alongside the question, so nobody waits for it.
 */
export function AccessGate({
  driveId,
  children,
}: {
  driveId: string;
  children: ReactNode;
}) {
  const directory = useSwitchboards();
  const me = useUser()?.address;
  const [answer, setAnswer] = useState<{ key: string; verdict: Verdict }>();
  const [copied, setCopied] = useState(false);
  const key = `${driveId}\n${me ?? ""}`;

  useEffect(() => {
    let current = true;
    void (async () => {
      const home = await homeOf(directory, driveId);
      if (home.kind !== "server") return;
      const probe = await probeDrive(home.base, driveId);
      if (current) setAnswer({ key, verdict: gateVerdict(probe, me) });
    })();
    return () => {
      current = false;
    };
  }, [directory, driveId, key, me]);

  const verdict = answer?.key === key ? answer.verdict : undefined;
  if (verdict?.kind === "anonymous")
    return (
      <Notice title="Sign in to track your time">
        <p>
          This space is protected, so it needs to know who you are. Signing in
          uses your Renown identity: no password, and only your wallet address
          is shared.
        </p>
        <RenownAuthButton />
      </Notice>
    );
  if (verdict?.kind === "unauthorized")
    return (
      <Notice title="You don't have access to this space yet">
        <p>
          Send this address to an admin of the space. Once they have added you,
          reload this page.
        </p>
        <button
          type="button"
          className="tt-btn-ghost max-w-full font-mono text-xs break-all"
          onClick={() =>
            void navigator.clipboard
              .writeText(verdict.address.toLowerCase())
              .then(() => setCopied(true))
          }
        >
          {copied ? "Copied" : verdict.address.toLowerCase()}
        </button>
      </Notice>
    );
  return <>{children}</>;
}

/** A full-page message in the app's own look. */
export function Notice({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid h-full place-items-center p-6">
      <div className="tt-card flex max-w-md flex-col items-center gap-4 p-8 text-center text-sm text-tt-muted">
        <h1 className="text-lg font-bold text-tt-text">{title}</h1>
        {children}
      </div>
    </div>
  );
}
