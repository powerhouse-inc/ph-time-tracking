/**
 * One JSON line with ids and counts. An address, a secret, what somebody works
 * on or an error's own text never gets here.
 */
export function logWebhooks(
  event: string,
  { error, ...fields }: Record<string, unknown>,
): void {
  const { name, code } = (error ?? {}) as { name?: unknown; code?: unknown };
  const kind = [name, code].filter((one) => typeof one === "string").join(" ");
  console.warn(
    JSON.stringify({
      ts: new Date().toISOString(),
      level: "warn",
      component: "time-tracking-webhooks",
      event,
      ...fields,
      ...(kind && { error: kind }),
    }),
  );
}
