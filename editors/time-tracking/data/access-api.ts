/** Asks the drive's server whether the person may open and change it. */
import { ambientRenownTokenProvider } from "@powerhousedao/reactor-browser";
import {
  mayChange,
  probeVerdict,
  readAnswer,
  type Answer,
  type Probe,
} from "./access.js";

type Reply = { status: number; body: unknown } | { failed: string };

async function post(
  url: string,
  query: string,
  variables: Record<string, unknown>,
): Promise<Reply> {
  let token: string | undefined;
  try {
    token = await ambientRenownTokenProvider();
  } catch {
    token = undefined;
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
    });
    const body: unknown = await res.json().catch(() => null);
    return { status: res.status, body };
  } catch (error) {
    return { failed: error instanceof Error ? error.message : String(error) };
  }
}

const unreachable = (failed: string) =>
  `The server could not be reached (${failed}).`;

/** Reads the drive itself: allowed, signed out, refused, or unreachable. */
export async function probeDrive(
  base: string,
  driveId: string,
): Promise<Probe> {
  // Asking for the document has the server load every file in the drive, so that
  // is left for when the short question doesn't say yes: only it says why.
  const served = await post(
    `${base}/graphql`,
    `query Served($id: String!) { documentServed(idOrSlug: $id) }`,
    { id: driveId },
  );
  if ("body" in served) {
    const { data } = readAnswer(served.status, served.body);
    const yes = data as { documentServed?: boolean } | undefined;
    if (yes?.documentServed === true) return { kind: "allowed" };
  }
  const reply = await post(
    `${base}/graphql`,
    `query Probe($id: String!) { document(idOrSlug: $id) { document { id } } }`,
    { id: driveId },
  );
  return "failed" in reply
    ? { kind: "unreachable" }
    : probeVerdict(reply.status, reply.body);
}

/** Asks one of the server's services in the person's name. */
export async function ask<T>(
  base: string,
  service: string,
  query: string,
  variables: Record<string, unknown>,
): Promise<Answer<T>> {
  const reply = await post(`${base}/graphql/${service}`, query, variables);
  return "failed" in reply
    ? { error: unreachable(reply.failed) }
    : (readAnswer(reply.status, reply.body) as Answer<T>);
}

/** Whether the person may change the drive: the server's own answer, as every write gets it. */
export async function askMayChange(
  base: string,
  driveId: string,
): Promise<boolean | undefined> {
  return mayChange(
    await ask(
      base,
      "auth",
      `query C($id: String!) { canExecuteOperation(documentIdOrSlug: $id, operationType: "ADD_FILE") }`,
      { id: driveId },
    ),
  );
}
