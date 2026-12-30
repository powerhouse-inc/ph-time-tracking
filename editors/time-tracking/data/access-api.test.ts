import { ambientRenownTokenProvider } from "@powerhousedao/reactor-browser";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { probeDrive } from "./access-api.js";

vi.mock("@powerhousedao/reactor-browser", () => ({
  ambientRenownTokenProvider: vi.fn(),
}));

const refusal = (code: string) =>
  Response.json({
    data: null,
    errors: [{ message: "No.", extensions: { code } }],
  });

/** The drive's server: counts what it is asked, and answers each question as told. */
function server(answers: {
  served: () => Response;
  document?: () => Response;
}) {
  const asked = { served: 0, document: 0 };
  const fetch = vi.fn((_url: string, init: RequestInit) => {
    const { query } = JSON.parse(init.body as string) as { query: string };
    const question = query.includes("documentServed") ? "served" : "document";
    asked[question]++;
    const answer =
      answers[question] ??
      (() => Response.json({ data: { document: { document: { id: "d" } } } }));
    return Promise.resolve().then(answer);
  });
  vi.stubGlobal("fetch", fetch);
  return { asked, fetch };
}
const served = (documentServed: boolean) => () =>
  Response.json({ data: { documentServed } });
const older = () =>
  Response.json(
    {
      errors: [
        {
          message:
            'Cannot query field "documentServed" on type "Query". Did you mean "document"?',
          extensions: { code: "GRAPHQL_VALIDATION_FAILED" },
        },
      ],
    },
    { status: 400 },
  );
const probe = async () => (await probeDrive("https://server.test", "d")).kind;

beforeEach(() => {
  vi.mocked(ambientRenownTokenProvider).mockResolvedValue("token");
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// It was one read of the drive with all its files for every opening.
it("lets a member in without having the server read the drive and its files", async () => {
  const { asked } = server({ served: served(true) });
  expect(await probe()).toBe("allowed");
  expect(asked).toEqual({ served: 1, document: 0 });
});

it("asks afresh every time, so a removed member is out and an added one is in", async () => {
  let member = true;
  const { asked } = server({
    served: () => served(member)(),
    document: () => refusal("FORBIDDEN"),
  });
  expect(await probe()).toBe("allowed");
  member = false;
  expect(await probe()).toBe("unauthorized");
  member = true;
  expect(await probe()).toBe("allowed");
  expect(asked).toEqual({ served: 3, document: 1 });
});

const offline = () => {
  throw new TypeError("Failed to fetch");
};
it.each([
  ["signed out", () => new Response(null, { status: 401 }), "anonymous"],
  ["no session", () => refusal("UNAUTHENTICATED"), "anonymous"],
  ["refused", () => refusal("FORBIDDEN"), "unauthorized"],
  ["a drive that is gone", () => refusal("NOT_FOUND"), "unreachable"],
  [
    "a failing server",
    () => new Response(null, { status: 500 }),
    "unreachable",
  ],
  ["offline", offline, "unreachable"],
  ["a member all the same", undefined, "allowed"],
])(
  "without a clear yes the drive itself says why: %s",
  async (_name, document, kind) => {
    for (const answer of [served(false), older, offline]) {
      const { asked } = server({ served: answer, document });
      expect(await probe()).toBe(kind);
      expect(asked).toEqual({ served: 1, document: 1 });
    }
  },
);

it("doesn't take a yes that comes with an error", async () => {
  server({
    served: () =>
      Response.json({
        data: { documentServed: true },
        errors: [{ message: "Oops" }],
      }),
    document: () => refusal("FORBIDDEN"),
  });
  expect(await probe()).toBe("unauthorized");
});
