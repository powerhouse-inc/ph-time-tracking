/**
 * What the drive's server says about the person: may they open it, and may
 * they change it. Taken over from Power BD.
 */
import { plainError } from "../lib/plain-error.js";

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

const UNSAID = "refused without a reason";

/** An HTTP status and GraphQL body, as an answer. */
export function readAnswer(status: number, body: unknown): Answer {
  if (status === 401)
    return {
      error: "You’re signed out. Please sign in again.",
      forbidden: true,
    };
  if (status < 200 || status >= 300)
    return { error: `Request failed: ${status}.` };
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
  | { kind: "unreachable" };

/** What reading the drive itself said: the same check every view will face. */
export function probeVerdict(status: number, body: unknown): Probe {
  if (status === 401) return { kind: "anonymous" };
  if (status < 200 || status >= 300) return { kind: "unreachable" };
  const json = (body ?? {}) as GraphQLBody & {
    data?: { document?: { document?: { id?: string } | null } | null };
  };
  const code = json.errors?.[0]?.extensions?.code;
  if (code === "UNAUTHENTICATED") return { kind: "anonymous" };
  if (code === "FORBIDDEN") return { kind: "unauthorized" };
  return !json.errors?.length && json.data?.document?.document?.id
    ? { kind: "allowed" }
    : { kind: "unreachable" };
}

export type Verdict =
  | { kind: "allowed" }
  | { kind: "anonymous" }
  /** Shown as signed in, but the server no longer takes the sign-in. */
  | { kind: "ended" }
  | { kind: "unauthorized"; address: string }
  | { kind: "unreachable" };

/**
 * The gate's verdict. Signed out, any refusal means "sign in". Signed in, a
 * sign-in that no longer counts means "sign in again", and only a real refusal
 * means "ask an admin", with the address that needs the grant.
 */
export function gateVerdict(
  probe: Probe,
  address: string | undefined,
): Verdict {
  if (probe.kind === "allowed" || probe.kind === "unreachable") return probe;
  if (!address) return { kind: "anonymous" };
  return probe.kind === "anonymous"
    ? { kind: "ended" }
    : { kind: "unauthorized", address };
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

/** Said by the document itself: it did not take a change. */
export class Refused extends Error {}
/** The server could not be reached. */
export class NoAnswer extends Error {}

interface Failure {
  response?: GraphQLBody & { status: number };
  cause?: unknown;
}

const isSignIn = /not signed in|authentication required/i;

/**
 * Whether the server read a change and said no. Anything else may have been the
 * way there, or a session that ended: the same change can still go through.
 */
export function wasRefused(error: unknown): error is Error {
  if (error instanceof Refused) return true;
  const { response } = (error ?? {}) as Failure;
  const first = response?.errors?.[0];
  if (!first || response.status === 401 || response.status >= 500) return false;
  const code = first.extensions?.code ?? "";
  return code !== "UNAUTHENTICATED" && !isSignIn.test(first.message ?? "");
}

const isLost = /^(TypeError|SyntaxError|TimeoutError|AbortError|NetworkError)$/;

/** Whether no answer came at all: a lost connection, or a server that is down. */
export function isUnanswered(error: unknown): boolean {
  const { response, cause } = (error ?? {}) as Failure;
  if (response) return response.status >= 500;
  if (error instanceof NoAnswer) return true;
  if (isLost.test((error as Error | undefined)?.name ?? "")) return true;
  return cause !== undefined && isUnanswered(cause);
}

const NO_CONNECTION =
  "No connection. This isn’t saved yet: try again when you are back online.";

/** What a document says when it takes no change, in words for the person. */
const REFUSALS: Record<string, string> = {
  "A timer is already running": "A timer is already running.",
  "No timer is running": "No timer is running any more.",
  "End must be after start": "The end has to be after the start.",
  "Entry not found": "This entry was deleted meanwhile.",
  "Member not found": "This person isn’t in the team any more.",
  "Member address already exists":
    "Somebody with this address is in the team already.",
  "Member id or address already exists":
    "Somebody with this address is in the team already.",
  "A currency has three letters": "A currency has three letters.",
};

/** Says that something didn’t work, in words for the person: “We couldn’t … ”. */
export const inWords = (error: unknown, what: string): string =>
  plainError(error, what).replaceAll("'", "’");

/** Why a change failed, in words for the person. */
export function reasonOf(error: unknown, what = "save your change"): string {
  if (isUnanswered(error)) return NO_CONNECTION;
  const { response } = (error ?? {}) as Failure;
  const first = response?.errors?.[0];
  const message = first?.message ?? (error as Error | undefined)?.message ?? "";
  const status = isSignIn.test(message) ? 401 : response?.status;
  return (
    REFUSALS[message] ??
    inWords(response ? { ...first, message, status } : error, what)
  );
}
