/** What is posted: a message in the words of the chat it is for, or JSON. */
import {
  dayFromKey,
  formatDuration,
} from "../../editors/time-tracking/lib/time.js";
import type { EntryNews, News, Work } from "./news.js";
import type { DeliveriesTable, WebhookForm } from "./schema.js";
import { DISCORD, MARKDOWN, oneLine, SLACK, type Dialect } from "./text.js";

/** What a webhook is told: news, how much was left out, or a test. */
export type Telling =
  | { is: "news"; news: News }
  | { is: "left_out"; count: number; at: string; space: News["space"] }
  | { is: "test"; by: string; at: string; space: News["space"] };

const MAX_WORD = 60;
const MAX_TEXT = 200;

type Piece =
  | string
  | { strong: string }
  | { link: string; url: string | null }
  | { mark: string; color?: string };

const word = (text: string) => oneLine(text, MAX_WORD);
const strong = (text: string): Piece => ({ strong: word(text) });
const titleOf = ({ description }: Work) =>
  oneLine(description, MAX_TEXT) || "No description";

/** "Mon, Dec 28, 09:00–10:30", as the person's own clock shows it. */
function whenOf({ start, end }: Work, timeZone: string): string {
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  });
  const day = new Intl.DateTimeFormat("en-CA", { timeZone }).format(
    new Date(start),
  );
  const named = dayFromKey(day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const from = clock.format(new Date(start));
  return `${named}, ${end ? `${from}–${clock.format(new Date(end))}` : from}`;
}

const projectOf = ({ project }: Work) => word(project?.name ?? "No project");
const tagsOf = ({ tags }: Work) => word(tags.join(", ")) || "none";

/** What is different, part by part. */
function changesIn({ before, entry, timeZone }: EntryNews): Piece[][] {
  if (!before) return [];
  const parts: [name: string, of: (work: Work) => string][] = [
    ["description", titleOf],
    ["project", projectOf],
    ["time", ({ seconds }) => formatDuration(seconds ?? 0)],
    ["when", (work) => whenOf(work, timeZone)],
    ["tags", tagsOf],
    ["billable", ({ billable }) => (billable ? "yes" : "no")],
  ];
  const changed = parts.filter(([, of]) => of(before) !== of(entry));
  const isLonger = changed.some(([name]) => name === "time");
  return (
    changed
      // Another end is another length already.
      .filter(([name]) => !(name === "when" && isLonger))
      .map(([name, of]) => [`${name} ${of(before)} → `, { strong: of(entry) }])
  );
}

function sentence(news: News, url: string | null): Piece[] {
  const who = strong(news.actor.name);
  if (news.event === "SETUP_CHANGED")
    return [who, ` ${news.did} `, strong(news.name)];
  const { entry, person, isDiscarded } = news;
  const what: Piece = { link: titleOf(entry), url };
  const time = strong(formatDuration(entry.seconds ?? 0));
  const theirs: Piece[] = person.isActor
    ? [" "]
    : [" ", strong(person.name), "’s "];
  const forThem: Piece[] = person.isActor ? [] : [" for ", strong(person.name)];
  switch (news.event) {
    case "TIMER_STARTED":
      return [who, " started working on ", what, ...forThem];
    case "TIMER_STOPPED":
      return isDiscarded
        ? [who, " discarded", ...theirs, "timer for ", what]
        : person.isActor
          ? [who, " worked ", time, " on ", what]
          : [who, " stopped", ...theirs, "timer: ", time, " on ", what];
    case "ENTRY_ADDED":
      return [who, " added ", time, " on ", what, ...forThem];
    case "ENTRY_CHANGED": {
      const changes = changesIn(news).flatMap((change, at) =>
        at ? [", ", ...change] : change,
      );
      return [
        ...[who, " changed", ...theirs, what],
        ...(changes.length > 0 ? [": ", ...changes] : []),
      ];
    }
    case "ENTRY_DELETED":
      return [who, " deleted", ...theirs, strong(titleOf(entry)), ", ", time];
  }
}

const render = (line: Piece[], to: Dialect) =>
  line
    .map((one) => {
      if (typeof one === "string") return to.words(one);
      if ("link" in one) return to.link(one.link, one.url);
      return to.strong("strong" in one ? one.strong : one.mark);
    })
    .join("");

/** The rest of what the time is, by name. */
function factsOf(news: News): { name: string; value: Piece[] }[] {
  const through = news.actor.through
    ? [{ name: "Through", value: [oneLine(news.actor.through, MAX_TEXT)] }]
    : [];
  if (news.event === "SETUP_CHANGED") return through;
  const { project, client, tags, billable } = news.entry;
  return [
    ...(project
      ? [
          {
            name: "Project",
            value: [
              {
                mark: word(project.name),
                ...(/^#[0-9a-f]{6}$/i.test(project.color) && {
                  color: project.color,
                }),
              },
            ],
          },
        ]
      : []),
    ...(client ? [{ name: "Client", value: [word(client)] }] : []),
    { name: "When", value: [whenOf(news.entry, news.timeZone)] },
    ...(tags.length > 0 ? [{ name: "Tags", value: [tagsOf(news.entry)] }] : []),
    ...(billable ? [{ name: "Billable", value: ["Yes"] }] : []),
    ...through,
  ];
}

function chatMessage(news: News, to: Dialect, url: string | null) {
  const facts = factsOf(news).map(({ name, value }) =>
    name === "Billable"
      ? "Billable"
      : name === "Through"
        ? `through ${render(value, to)}`
        : render(value, { ...to, strong: to.words }),
  );
  const first = render(sentence(news, url), to);
  return facts.length > 0 ? `${first}\n${facts.join(" · ")}` : first;
}

/** The same as a card, which Power Chat draws. */
function cardOf(news: News, url: string | null) {
  const line = sentence(news, url).map((piece) =>
    typeof piece === "object" && "link" in piece && !piece.url
      ? { strong: piece.link }
      : piece,
  );
  return {
    line,
    facts: factsOf(news),
    quotes: [],
    ...(url && { open: { name: "Open Time Tracking", url } }),
  };
}

const textOf = (told: Telling, to: Dialect, url: string | null): string =>
  told.is === "news"
    ? chatMessage(told.news, to, url)
    : told.is === "test"
      ? `This is a test from Time Tracking, sent by ${to.strong(word(told.by))}. News about ${to.strong(word(told.space.name))} will show up here.`
      : told.count === 1
        ? "1 more change isn’t shown, because there were too many at once."
        : `${told.count} more changes aren’t shown, because there were too many at once.`;

const DISCORD_HOSTS = new Set([
  "discord.com",
  "ptb.discord.com",
  "canary.discord.com",
  "discordapp.com",
]);
const SLACK_HOSTS = new Set(["hooks.slack.com", "hooks.slack-gov.com"]);

/** Discord also answers at `…/slack` and `…/github`, which want other bodies than its own. */
export function plainAddress(url: URL): void {
  if (DISCORD_HOSTS.has(url.host))
    url.pathname = url.pathname.replace(/\/(?:slack|github)\/?$/, "");
}

/** Discord's flag for a message whose links show no preview. */
const NO_PREVIEWS = 4;

function chatBody(told: Telling, to: Receiver): object {
  if (DISCORD_HOSTS.has(to.host))
    return {
      content: textOf(told, DISCORD, to.appUrl),
      allowed_mentions: { parse: [] },
      flags: NO_PREVIEWS,
    };
  if (SLACK_HOSTS.has(to.host))
    return {
      text: textOf(told, SLACK, to.appUrl),
      mrkdwn: false,
      unfurl_links: false,
      unfurl_media: false,
    };
  const isPowerChat = /\/webhooks\/[a-f0-9]{32,}$/.test(to.path);
  return {
    text: textOf(told, MARKDOWN, to.appUrl),
    ...(told.is === "news" &&
      isPowerChat && { card: cardOf(told.news, to.appUrl) }),
  };
}

function jsonBody(told: Telling, delivery: string): object {
  if (told.is !== "news") {
    const { is: event, at, space } = told;
    return {
      ...{ event, delivery, at, space },
      ...(told.is === "left_out" && { count: told.count }),
    };
  }
  const { event, at, space, actor, ...rest } = told.news;
  return { event, delivery, at, space, actor, ...rest };
}

interface Receiver {
  form: WebhookForm;
  host: string;
  /** The path of its address, by which some chats are told apart. */
  path: string;
  /** Where people open the space. */
  appUrl: string | null;
}

export const bodyOf = (told: Telling, delivery: string, to: Receiver): string =>
  JSON.stringify(
    to.form === "JSON" ? jsonBody(told, delivery) : chatBody(told, to),
  );

/** How the list of deliveries calls it. */
export const headOf = (
  told: Telling,
): Pick<DeliveriesTable, "event" | "about"> => ({
  event: told.is === "news" ? told.news.event : told.is,
  about:
    told.is !== "news"
      ? ""
      : told.news.event === "SETUP_CHANGED"
        ? word(told.news.name)
        : word(`${told.news.person.name}: ${titleOf(told.news.entry)}`),
});
