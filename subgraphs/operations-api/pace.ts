/** Limits, kept in memory: they are the only place that knows an address. */
import { isIPv6 } from "node:net";

const MOST_KEYS = 5000;

export class Pace {
  private readonly times = new Map<string, number[]>();

  constructor(
    private readonly most: number,
    private readonly withinMs: number,
  ) {}

  allows(key: string, now = Date.now()): boolean {
    const recent = (this.times.get(key) ?? []).filter(
      (at) => now - at < this.withinMs,
    );
    const ok = recent.length < this.most;
    if (ok) recent.push(now);
    this.times.delete(key);
    this.times.set(key, recent);
    if (this.times.size > MOST_KEYS) {
      const [oldest] = this.times.keys();
      this.times.delete(oldest);
    }
    return ok;
  }
}

/** The part of an IPv6 address that one connection has to itself. */
function network(address: string): string {
  if (!isIPv6(address)) return address;
  const mapped = /^::ffff:([\d.]+)$/i.exec(address);
  if (mapped) return mapped[1];
  const [head, tail = ""] = address.split("::");
  const groups = (part: string) => (part ? part.split(":") : []);
  const missing = 8 - groups(head).length - groups(tail).length;
  const all = address.includes("::")
    ? [...groups(head), ...Array<string>(missing).fill("0"), ...groups(tail)]
    : groups(head);
  return all
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":");
}

/**
 * Who sent a request. A caller can write the header themselves, and each proxy
 * adds what it saw at the end, so only the last entry says anything. Null
 * without a proxy: then the limit for each survey has to do.
 */
export function addressOf(headers: Headers): string | null {
  const last = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return last ? network(last.toLowerCase()).slice(0, 64) : null;
}
