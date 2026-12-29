/**
 * The survey link, open to the whole internet: it shows an open survey as a
 * page and adds one response to it. It never shows a response, and a link that
 * is wrong looks the same as one that was replaced.
 */
import { randomUUID } from "node:crypto";
import type { ScopedRouteHandle, Subgraph } from "@powerhousedao/reactor-api";
import { Survey } from "../../document-models/survey/index.js";
import { readAnswers } from "../../survey-page/answers.js";
import {
  messagePage,
  surveyPage,
  SURVEY_PAGE_POLICY,
} from "../../survey-page/page.js";
import { readSurveys } from "../../editors/operations/lib/read.js";
import { addressOf, Pace } from "./pace.js";

const PATH = "s/:link";
/** More than anybody asks; it keeps a flood from growing the document forever. */
export const MOST_RESPONSES = 2000;
const MOST_BYTES = 512 * 1024;
const TEN_MINUTES = 10 * 60_000;
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type Reactor = {
  read: Pick<Subgraph["readClient"], "get">;
  write: Pick<Subgraph["reactorClient"]["write"], "execute">;
};

function html(status: number, body: string): Response {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-security-policy": SURVEY_PAGE_POLICY,
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}

const gone = () =>
  html(
    404,
    messagePage(
      "This link doesn't work",
      "It may have been replaced. Ask the person who sent it for a new one.",
    ),
  );
const closed = () =>
  html(
    410,
    messagePage("This survey is closed", "It doesn't take answers any more."),
  );
const thanks = () =>
  html(
    200,
    messagePage(
      "Thank you",
      "Your answers were sent. You can close this page.",
    ),
  );
const tooMany = () =>
  html(
    429,
    messagePage(
      "Too many answers at once",
      "Go back, wait a few minutes and send it again.",
    ),
  );
const failed = () =>
  html(
    502,
    messagePage("That didn't work", "Go back and send it again in a moment."),
  );

/** The survey a link opens, or null; a template can't be answered. */
async function surveyAt(read: Reactor["read"], link: string) {
  const [id, token, ...rest] = link.split("~");
  if (!id || !token || rest.length > 0) return null;
  const document = await read.get(id).catch(() => null);
  const [survey] = readSurveys(document ? [document] : []);
  return survey?.kind === "SURVEY" &&
    survey.status !== "DRAFT" &&
    survey.shareToken === token
    ? survey
    : null;
}

export function openSurveys(
  http: Pick<Subgraph["http"], "get" | "post">,
  { read, write }: Reactor,
): ScopedRouteHandle[] {
  const perPerson = new Pace(30, TEN_MINUTES);
  const perSurvey = new Pace(300, TEN_MINUTES);

  return [
    http.get(PATH, { auth: "public" }, async (request, { params }) => {
      const survey = await surveyAt(read, params.link);
      if (!survey) return gone();
      if (new URL(request.url).searchParams.has("sent")) return thanks();
      if (survey.status !== "OPEN") return closed();
      return html(200, surveyPage(survey, { responseId: randomUUID() }));
    }),

    http.post(
      PATH,
      { auth: "public", body: "parsed", maxBodyBytes: MOST_BYTES },
      async (request, { params }) => {
        const survey = await surveyAt(read, params.link);
        if (!survey) return gone();
        const { id } = survey;
        if (survey.status !== "OPEN") return closed();

        const form = new URLSearchParams(await request.text());
        const given = form.get("response") ?? "";
        const responseId = ID.test(given) ? given : randomUUID();
        /** Sends the browser on, so a reload doesn't send the answers again. */
        const sent = () =>
          new Response(null, { status: 303, headers: { location: "?sent=1" } });
        if (survey.responses.some((response) => response.id === responseId))
          return sent();

        const { answers, missing } = readAnswers(survey.questions, form);
        if (missing.size > 0)
          return html(
            422,
            surveyPage(survey, { responseId, sent: form, missing }),
          );

        const address = addressOf(request.headers);
        if (
          survey.responses.length >= MOST_RESPONSES ||
          (address && !perPerson.allows(`${id} ${address}`)) ||
          !perSurvey.allows(id)
        )
          return tooMany();

        const handle = await write.execute(id, "main", [
          Survey.actions.addResponse({
            id: responseId,
            submittedAt: new Date().toISOString(),
            answers,
          }),
        ]);
        const { job } = await handle.readable;
        return job.result?.allApplied === false ? failed() : sent();
      },
    ),
  ];
}
