/** Public profiles, from the same Renown as Connect. */
import { z } from "zod";

const field = z.string().nullish();
const profile = z.object({
  ethAddress: field,
  documentId: field,
  displayName: field,
  handle: field,
  username: field,
  avatar: field,
  userImage: field,
});
type RawProfile = z.infer<typeof profile>;

export interface Profile {
  name: string | null;
  pictures: string[];
}

const ADDRESS_LIKE =
  /^0x(?:[0-9a-f]{40}|[0-9a-f]{2,}(?:\.{2,}|…)[0-9a-f]{2,})$/i;

/** What shows nothing; but between letters or emoji a joiner changes how they look. */
const HIDDEN =
  /(?!(?<=[\p{L}\p{M}\p{Emoji}\uFE0F])[\u200C\u200D](?=[\p{L}\p{Emoji}]))\p{C}/gu;

export function tidy(raw: string | null | undefined) {
  const name = (raw ?? "")
    .replace(/\s+/g, " ")
    .replace(HIDDEN, "")
    .trim()
    .replace(/\s*\((?:[0-9a-f]{2}){2,20}\)$/i, "")
    .slice(0, 64)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trim();
  return name && !ADDRESS_LIKE.test(name) ? name : null;
}

export function profileName({ displayName, handle, username }: RawProfile) {
  return tidy(displayName) ?? tidy(handle) ?? tidy(username);
}

function read(user?: RawProfile | null, switchboard?: string): Profile {
  const pictures: string[] = [];
  const upload = /^attachment:\/\/v1:([0-9a-f]{12})/.exec(user?.avatar ?? "");
  if (upload && user?.documentId && switchboard) {
    pictures.push(
      `${switchboard}/api/@powerhousedao/renown-package/media/${encodeURIComponent(user.documentId)}/avatar?v=${upload[1]}`,
    );
  }
  const url = user?.userImage?.trim() ?? "";
  if (/^https:\/\//i.test(url) && url.length <= 2048 && URL.canParse(url))
    pictures.push(url);
  return { name: user ? profileName(user) : null, pictures };
}

const query = `query($input: RenownUsersInput!) {
  renownUsers(input: $input) { documentId ethAddress displayName handle username avatar userImage }
}`;

const directory = z.object({ endpoint: z.url({ protocol: /^https?$/ }) });
const batch = z.object({
  data: z.object({
    renownUsers: z.array(profile.extend({ ethAddress: z.string() })),
  }),
  errors: z.array(z.unknown()).max(0).optional(),
});
const single = z.object({ profile: profile.nullable() });

/** A missing answer is different from a profile with no name or picture. */
export async function readProfiles(
  base: string,
  addresses: string[],
  signal = new AbortController().signal,
): Promise<Map<string, Profile>> {
  if (!addresses.length) return new Map();
  async function json(url: string, body?: unknown): Promise<unknown> {
    signal.throwIfAborted();
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      ...(body !== undefined && {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    if (!response.ok) throw new Error(`Renown answered ${response.status}.`);
    return response.json();
  }

  try {
    const { endpoint } = directory.parse(await json(`${base}/api/switchboard`));
    const variables = { input: { ethAddresses: addresses } };
    const { data } = batch.parse(await json(endpoint, { query, variables }));
    const switchboard = endpoint.replace(/\/graphql(?:\/.*)?$/, "");
    const users = new Map(
      data.renownUsers.map((user) => [user.ethAddress.toLowerCase(), user]),
    );
    return new Map(addresses.map((a) => [a, read(users.get(a), switchboard)]));
  } catch {
    // Limit single requests, and stop at one if Renown is down.
    const ask = async (ethAddress: string) => {
      const result = single.parse(
        await json(`${base}/api/profile`, { ethAddress }),
      );
      const wallet = result.profile?.ethAddress;
      if (wallet && wallet.toLowerCase() !== ethAddress)
        throw new Error("Renown answered for a different wallet.");
      return [ethAddress, read(result.profile)] as const;
    };
    const [one, ...others] = addresses.slice(0, 20);
    const first = await ask(one);
    return new Map([first, ...(await Promise.all(others.map(ask)))]);
  }
}
