import { hkdfSync } from "node:crypto";
import { hostAndPort } from "./public-post.js";

export const MAX_WEBHOOKS = 25;
export const MAX_DELIVERIES = 50;
export const MAX_NAME = 80;

/** Changes to one thing that follow each other within this are one message. */
export const QUIET_MS = 5_000;
/** And none waits longer for the ones after it. */
export const LONGEST_MS = 30_000;
/** What happened longer ago than this when it arrives isn't news. */
export const OLD_MS = 60 * 60_000;
/** Messages a minute, for each webhook. */
export const A_MINUTE = 30;
export const TESTS_A_MINUTE = 5;

/** How long after each failed try the next one comes. */
export const RETRY_MS = [20_000, 2 * 60_000, 10 * 60_000];
/** Nothing arrives later than this. */
export const TOO_LATE_MS = 15 * 60_000;
export const TRY_MS = 10_000;
/** A try that didn't end by then was cut off with its server. */
export const CLAIM_MS = 60_000;
/** How often to look for what another server, or this one before a restart, left. */
export const LOOK_MS = 15_000;

/**
 * What addresses and secrets are sealed with: a key of its own, made from the
 * one that the Switchboard keeps its secrets with. Undefined when it has none.
 */
export function webhookKey(): Buffer | undefined {
  const master = process.env.PH_WORKFLOWS_SECRETS_MASTER_KEY?.trim() ?? "";
  if (!/^[0-9a-f]{64}$/i.test(master)) return undefined;
  const label = "time-tracking/webhooks/v1";
  return Buffer.from(
    hkdfSync("sha256", Buffer.from(master, "hex"), "", label, 32),
  );
}

/**
 * The places in TIME_TRACKING_WEBHOOK_HOSTS that may be private and without
 * encryption, such as `localhost:3773`. One without a port counts for none.
 */
export function namedHosts(
  setting = process.env.TIME_TRACKING_WEBHOOK_HOSTS,
): ReadonlySet<string> {
  const named = (setting ?? "")
    .split(",")
    .map((one) => one.trim())
    .filter(
      (one) =>
        /^[^/@?#\s]+:\d{1,5}$/.test(one) && URL.canParse(`http://${one}`),
    );
  return new Set(named.map((one) => hostAndPort(new URL(`http://${one}`))));
}
