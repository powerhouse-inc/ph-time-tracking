/**
 * What the drive's server says about the person: may they open it, and may
 * they change it. Taken over from Power BD.
 */

/** What a call to the server's permission service came back with. */
export interface Answer<T = unknown> {
  data?: T;
  error?: string;
  /** The server refused: not signed in, or no right to ask. */
  forbidden?: boolean;
}

interface GraphQLBody {
  data?: unknown;
  errors?: { message?: string; extensions?: { code?: string } }[];
}

const UNSAID = "The server refused without saying why.";

/** An HTTP status and GraphQL body, as an answer. */
export function readAnswer(status: number, body: unknown): Answer {
  if (status === 401)
    return {
      error: "Not signed in, or the session has ended.",
      forbidden: true,
    };
  if (status < 200 || status >= 300)
    return { error: `The server answered HTTP ${status}.` };
  const json = (body ?? {}) as GraphQLBody;
  const first = json.errors?.[0];
  if (first)
    return {
      error: first.message ?? UNSAID,
      forbidden: first.extensions?.code === "FORBIDDEN",
    };
  return { data: json.data };
}

export type Probe =
  | { kind: "allowed" }
  | { kind: "anonymous" }
  | { kind: "unauthorized" }
  | { kind: "unreachable"; detail: string };

/** What reading the drive itself said: the same check every view will face. */
export function probeVerdict(status: number, body: unknown): Probe {
  if (status === 401) return { kind: "anonymous" };
  if (status < 200 || status >= 300)
    return {
      kind: "unreachable",
      detail: `The server answered HTTP ${status}.`,
    };
  const json = (body ?? {}) as GraphQLBody & {
    data?: { document?: { document?: { id?: string } | null } | null };
  };
  const first = json.errors?.[0];
  if (first) {
    const code = first.extensions?.code;
    if (code === "UNAUTHENTICATED") return { kind: "anonymous" };
    if (code === "FORBIDDEN") return { kind: "unauthorized" };
    return { kind: "unreachable", detail: first.message ?? UNSAID };
  }
  return json.data?.document?.document?.id
    ? { kind: "allowed" }
    : {
        kind: "unreachable",
        detail: "The space was not found on this server.",
      };
}

export type Verdict =
  | { kind: "allowed" }
  | { kind: "anonymous" }
  | { kind: "unauthorized"; address: string }
  | { kind: "unreachable"; detail: string };

/**
 * The gate's verdict. Signed out, any refusal means "sign in". Signed in, any
 * refusal means "ask an admin", with the address that needs the grant.
 */
export function gateVerdict(
  probe: Probe,
  address: string | undefined,
): Verdict {
  if (probe.kind === "allowed" || probe.kind === "unreachable") return probe;
  return address ? { kind: "unauthorized", address } : { kind: "anonymous" };
}

/**
 * Whether the person may change the space, from asking the server
 * `canExecuteOperation` (the check every write faces); undefined when it
 * could not say, so a server that does not answer never locks anyone out.
 */
export function mayChange(answer: Answer): boolean | undefined {
  const value = (answer.data as { canExecuteOperation?: unknown } | undefined)
    ?.canExecuteOperation;
  return typeof value === "boolean" ? value : undefined;
}

/** What a view-only member is told when they try to change something. */
export const VIEW_ONLY =
  "You can view this space but not change it. Ask an admin of the space for access to edit.";
