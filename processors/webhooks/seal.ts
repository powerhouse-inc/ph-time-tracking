/** Addresses, secrets and waiting messages lie sealed in the tables. */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function sealText(text: string, key: Buffer): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const sealed = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const whole = Buffer.concat([iv, cipher.getAuthTag(), sealed]);
  return `v1.${whole.toString("base64")}`;
}

/** Undefined when it was sealed with another key. */
export function openText(sealed: string, key: Buffer): string | undefined {
  const raw = Buffer.from(sealed.slice("v1.".length), "base64");
  try {
    const cipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    cipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([
      cipher.update(raw.subarray(28)),
      cipher.final(),
    ]).toString("utf8");
  } catch {
    return undefined;
  }
}
