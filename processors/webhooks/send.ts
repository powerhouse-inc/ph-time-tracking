/** One try to deliver, and what became of it. */
import { createHmac } from "node:crypto";
import { TRY_MS } from "./config.js";
import { NotAllowed, postPublic, type Find } from "./public-post.js";

/** How a try went; `reason` is shown to the admins, in our own words only. */
export type Outcome =
  | { is: "sent"; status: number }
  | { is: "refused" | "again"; status: number | null; reason: string };

const LOST_NAME = new Set(["ENOTFOUND", "EAI_AGAIN", "ENODATA", "ETIMEOUT"]);

export const signature = (secret: string, body: Buffer) =>
  `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;

/** Never an error's own text, which can have the address in it. */
function troubleOf(error: unknown, late: boolean): Outcome {
  if (error instanceof NotAllowed)
    return {
      is: "refused",
      status: null,
      reason: "The address isn't open to the internet.",
    };
  const { code } = error as { code?: unknown };
  const reason = late
    ? `No answer within ${TRY_MS / 1000} seconds.`
    : typeof code === "string" && LOST_NAME.has(code)
      ? "The address couldn't be found."
      : "The service couldn't be reached.";
  return { is: "again", status: null, reason };
}

export async function deliver(
  to: { address: string; secret: string | null },
  what: { id: string; event: string; body: string },
  reach: { named: ReadonlySet<string>; find?: Find },
): Promise<Outcome> {
  const body = Buffer.from(what.body, "utf8");
  const signal = AbortSignal.timeout(TRY_MS);
  let status: number;
  try {
    status = await postPublic(to.address, {
      body,
      headers: {
        "content-type": "application/json",
        "user-agent": "Time-Tracking-Webhooks",
        "x-time-tracking-event": what.event,
        "x-time-tracking-delivery": what.id,
        ...(to.secret !== null && {
          "x-hub-signature-256": signature(to.secret, body),
        }),
      },
      signal,
      ...reach,
    });
  } catch (error) {
    return troubleOf(error, signal.aborted);
  }
  if (status >= 200 && status <= 299) return { is: "sent", status };
  if (status >= 300 && status <= 399)
    return {
      is: "refused",
      status,
      reason: "The service points to another address, which isn't followed.",
    };
  // Too slow, too busy or broken may pass; anything else says no.
  const passes = status === 408 || status === 429 || status >= 500;
  return {
    is: passes ? "again" : "refused",
    status,
    reason: `The service answered ${status}.`,
  };
}
