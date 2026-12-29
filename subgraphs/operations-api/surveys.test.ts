import { describe, expect, it } from "vitest";
import {
  addQuestion,
  addSection,
  closeSurvey,
  publishSurvey,
  reducer,
  setSurveyKind,
  setTitle,
  utils,
  type SurveyDocument,
} from "../../document-models/survey/v1/index.js";
import { addressOf, Pace } from "./pace.js";
import { openSurveys } from "./surveys.js";

const RESPONSE = "11111111-1111-4111-8111-111111111111";

function survey(): SurveyDocument {
  let doc = utils.createDocument();
  doc = reducer(doc, setTitle({ title: "How was it?" }));
  doc = reducer(doc, addSection({ id: "s1", title: "You" }));
  doc = reducer(
    doc,
    addQuestion({
      id: "q1",
      sectionId: "s1",
      type: "SHORT_TEXT",
      title: "Your name",
      required: true,
    }),
  );
  return reducer(
    doc,
    publishSurvey({
      shareToken: "token",
      publishedAt: "2026-12-28T00:00:00.000Z",
    }),
  );
}

type Answer = (
  request: Request,
  context: { params: { link: string } },
) => Promise<Response>;

/** The survey routes over one document that takes the actions for real. */
function serve(start: SurveyDocument) {
  let document = start;
  const routes: Partial<Record<"get" | "post", Answer>> = {};
  const keep =
    (method: "get" | "post") =>
    (_path: string, _options: unknown, handler: Answer) => {
      routes[method] = handler;
      return { dispose: () => undefined };
    };
  openSurveys(
    { get: keep("get"), post: keep("post") } as never,
    {
      read: {
        get: (id: string) =>
          id === document.header.id
            ? Promise.resolve(document)
            : Promise.reject(new Error("not found")),
      },
      write: {
        execute: (_id: string, _branch: string, actions: never[]) => {
          for (const action of actions) document = reducer(document, action);
          return Promise.resolve({
            readable: Promise.resolve({
              job: { result: { allApplied: true } },
            }),
          });
        },
      },
    } as never,
  );
  const link = `${document.header.id}~token`;
  return {
    link,
    responses: () => document.state.global.responses,
    get: (at = link, query = "") =>
      routes.get!(new Request(`https://x.test/s/${at}${query}`), {
        params: { link: at },
      }),
    post: (fields: Record<string, string>, from = "1.2.3.4", at = link) =>
      routes.post!(
        new Request(`https://x.test/s/${at}`, {
          method: "POST",
          headers: { "x-forwarded-for": from },
          body: new URLSearchParams(fields),
        }),
        { params: { link: at } },
      ),
  };
}

describe("the survey link", () => {
  it("shows an open survey without scripts or caching", async () => {
    const response = await serve(survey()).get();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-security-policy")).toContain(
      "default-src 'none'",
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toContain("Your name");
  });

  it("looks the same for a wrong token, a wrong id and a template", async () => {
    const open = serve(survey());
    const id = open.link.split("~")[0];
    const template = serve(
      reducer(survey(), setSurveyKind({ kind: "TEMPLATE" })),
    );
    const pages = await Promise.all([
      open.get(`${id}~wrong`),
      open.get("nobody~token"),
      open.get(id),
      template.get(),
    ]);
    expect(pages.map((page) => page.status)).toEqual([404, 404, 404, 404]);
  });

  it("keeps an answer once when it is sent twice", async () => {
    const page = serve(survey());
    const fields = { response: RESPONSE, "q:q1": "Ada" };
    const first = await page.post(fields);
    const second = await page.post(fields);
    expect([first.status, second.status]).toEqual([303, 303]);
    expect(first.headers.get("location")).toBe("?sent=1");
    expect(page.responses()).toHaveLength(1);
    expect(page.responses()[0].answers[0].text).toBe("Ada");
    expect((await page.get(page.link, "?sent=1")).status).toBe(200);
  });

  it("asks again when a required answer is missing", async () => {
    const page = serve(survey());
    const response = await page.post({ "q:q1": " " });
    expect(response.status).toBe(422);
    expect(page.responses()).toHaveLength(0);
  });

  it("takes nothing once the survey is closed", async () => {
    const page = serve(
      reducer(survey(), closeSurvey({ closedAt: "2026-12-29T00:00:00.000Z" })),
    );
    expect((await page.get()).status).toBe(410);
    expect((await page.post({ "q:q1": "Ada" })).status).toBe(410);
    expect(page.responses()).toHaveLength(0);
  });

  it("slows down one sender, not the others", async () => {
    const page = serve(survey());
    for (let i = 0; i < 30; i++) await page.post({ "q:q1": "Ada" });
    expect((await page.post({ "q:q1": "Ada" })).status).toBe(429);
    expect((await page.post({ "q:q1": "Bo" }, "5.6.7.8")).status).toBe(303);
    expect(page.responses()).toHaveLength(31);
  });
});

describe("Pace", () => {
  it("allows again once the time has passed", () => {
    const pace = new Pace(1, 1000);
    expect([
      pace.allows("a", 0),
      pace.allows("a", 500),
      pace.allows("a", 1000),
    ]).toEqual([true, false, true]);
  });
  it("believes only what the last proxy wrote", () => {
    const of = (value: string) =>
      addressOf(new Headers({ "x-forwarded-for": value }));
    expect(of("9.9.9.9, 1.2.3.4")).toBe("1.2.3.4");
    expect(of("2001:db8:1:2:3:4:5:6")).toBe(of("2001:db8:1:2::9"));
    expect(of("::ffff:1.2.3.4")).toBe("1.2.3.4");
    expect(addressOf(new Headers())).toBeNull();
  });
});
