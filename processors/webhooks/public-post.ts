/**
 * Posts to what anyone on the internet could reach, and to nothing else.
 *
 * An admin decides where a webhook goes, and the Switchboard can reach places
 * they can't: the database and the machines next to it, or the address where
 * a cloud hands out its keys. So the name is looked up here, at each try, only
 * public addresses are connected to, and a redirect isn't followed.
 */
import type { LookupAddress } from "node:dns";
import { Resolver } from "node:dns/promises";
import { request as overHttp } from "node:http";
import { request as overHttps } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

const PRIVATE = new BlockList();
for (const net of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  // What every machine at Azure can ask about itself.
  "168.63.129.16/32",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/4",
  "240.0.0.0/4",
  // Within what is public in IPv6: tunnels, which may lead back inside, and
  // addresses for documentation.
  "2001::/23",
  "2001:db8::/32",
  "2002::/16",
  "3fff::/20",
]) {
  const [address, bits] = net.split("/");
  const family = isIP(address) === 4 ? "ipv4" : "ipv6";
  PRIVATE.addSubnet(address, Number(bits), family);
}
const PUBLIC_V6 = new BlockList();
PUBLIC_V6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !PRIVATE.check(address, "ipv4");
  if (family !== 6) return false;
  return PUBLIC_V6.check(address, "ipv6") && !PRIVATE.check(address, "ipv6");
}

/** The address isn't one that may be sent to. */
export class NotAllowed extends Error {}

export type Find = (name: string) => Promise<LookupAddress[]>;

/**
 * The addresses of a name, asked of the name servers themselves. The system
 * looks up only a few names at a time for the whole process: some whose
 * servers never answer would keep everything waiting that connects by name.
 */
const addressesOf: Find = async (name) => {
  const names = new Resolver({ timeout: 2000, tries: 2 });
  const [four, six] = await Promise.allSettled([
    names.resolve4(name),
    names.resolve6(name),
  ]);
  const found = [four, six].flatMap((answer, i) =>
    answer.status === "fulfilled"
      ? answer.value.map((address) => ({ address, family: i === 0 ? 4 : 6 }))
      : [],
  );
  if (found.length === 0 && four.status === "rejected") throw four.reason;
  return found;
};

/** Looks a name up and gives only the public ones of its addresses. */
const lookupPublic =
  (find: Find = addressesOf): LookupFunction =>
  (hostname, options, callback) => {
    find(hostname).then(
      (found) => {
        const open = found.filter(({ address }) => isPublicAddress(address));
        if (open.length === 0) callback(new NotAllowed("it isn't public"), []);
        else if (options.all) callback(null, open);
        else callback(null, open[0].address, open[0].family);
      },
      (error: Error) => callback(error, []),
    );
  };

/** Which place an address leads to: its name and its port, as `localhost:3773`. */
export const hostAndPort = (url: URL) =>
  `${url.hostname}:${url.port || (url.protocol === "https:" ? "443" : "80")}`;

const bare = (url: URL) => url.hostname.replace(/^\[|\]$/g, "");

/**
 * Whether something may be sent to this address. Places that whoever runs the
 * server named may be private and without encryption; all others are public,
 * encrypted, and on a port that no service of a system has.
 */
export function checkTarget(url: URL, named: ReadonlySet<string>): void {
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw new NotAllowed("such an address isn't sent to");
  if (url.username || url.password)
    throw new NotAllowed("an address with a password isn't sent to");
  if (named.has(hostAndPort(url))) return;
  if (url.protocol !== "https:") throw new NotAllowed("it isn't encrypted");
  if (url.port && Number(url.port) < 1024)
    throw new NotAllowed("this port isn't sent to");
  if (isIP(bare(url)) && !isPublicAddress(bare(url)))
    throw new NotAllowed("it isn't public");
}

/** The same, and that its name leads to a public address right now. */
export async function checkReach(
  url: URL,
  named: ReadonlySet<string>,
  find?: Find,
): Promise<void> {
  checkTarget(url, named);
  if (named.has(hostAndPort(url)) || isIP(bare(url))) return;
  await new Promise<void>((resolve, reject) => {
    lookupPublic(find)(url.hostname, { all: true }, (error) =>
      error ? reject(error) : resolve(),
    );
  });
}

export type Posting = {
  body: Buffer;
  headers: Record<string, string>;
  signal: AbortSignal;
  named: ReadonlySet<string>;
  find?: Find;
};

/**
 * Posts to one address and gives the status of the answer. Its text is never
 * read, and a redirect is an answer like any other.
 */
export async function postPublic(
  address: string,
  { body, headers, signal, named, find }: Posting,
): Promise<number> {
  const url = new URL(address);
  checkTarget(url, named);
  // The system knows names of its own network that name servers don't.
  const isNamed = named.has(hostAndPort(url));
  return new Promise((resolve, reject) => {
    const send = url.protocol === "https:" ? overHttps : overHttp;
    const request = send(url, {
      method: "POST",
      // A connection of its own: none that was opened for something else.
      agent: false,
      ...(isNamed ? {} : { lookup: lookupPublic(find) }),
      signal,
      headers: { ...headers, "content-length": String(body.byteLength) },
    });
    request.on("response", (answer) => {
      resolve(answer.statusCode ?? 0);
      answer.destroy();
    });
    request.on("error", reject);
    request.on("close", () => reject(new Error("no answer")));
    request.end(body);
  });
}
