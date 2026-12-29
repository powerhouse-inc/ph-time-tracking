/**
 * People's words in a message for another chat: they mean only themselves
 * there. A title can't break the link it stands in, make a line bold, or
 * notify anybody.
 */

/** Takes no room; behind an @ it mentions nobody, and in front of a mark there is no mark. */
export const NOTHING = "\u200b";

/** Characters that show nothing, or turn the text around them. */
const HIDDEN =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000B-\u001F\u007F\u200B\u202A-\u202E\u2066-\u2069\uE000-\uF8FF]/g;

/** The text on one line, at most `most` characters long. */
export function oneLine(text: string, most: number): string {
  const line = text
    .replace(/[\r\n\t]+/g, " ")
    .replace(HIDDEN, "")
    .replace(/\s+/g, " ")
    .trim();
  const letters = Array.from(line);
  return letters.length <= most
    ? line
    : `${letters
        .slice(0, most - 1)
        .join("")
        .trimEnd()}…`;
}

const quiet = (text: string) =>
  text.replace(/@(?=\S)/g, (at, i: number) =>
    // Not in ann@example.com.
    /[\p{L}\p{N}]$/u.test(text.slice(0, i)) ? at : at + NOTHING,
  );

/** How a chat writes what a message is made of. */
export type Dialect = {
  words: (text: string) => string;
  strong: (text: string) => string;
  link: (label: string, url: string | null) => string;
};

/** Characters that would end an address in a link. */
const addressFor = (url: string) =>
  new URL(url).href.replace(
    /[()<>|*`\\[\]\s]/g,
    (one) =>
      `%${one.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`,
  );

function markdown(angle: Record<"&" | "<" | ">", string>): Dialect {
  const words = (text: string) =>
    quiet(text)
      // A \ is a \, also in front of a mark that gets one of its own.
      .replace(/\\/g, `\\${NOTHING}`)
      .replace(/[*_~`[\]|]/g, "\\$&")
      // What makes a heading, a list or a rule of a line that begins with it.
      .replace(/^(?:#+|[-+=]+#?)(?=\s|$)/, "\\$&")
      .replace(/^(\d+)(?=[.)](?:\s|$))/, "$1\\")
      .replace(/[&<>]/g, (one) => angle[one as "&"]);
  const strong = (text: string) =>
    text.includes("*") || !text ? words(text) : `**${words(text)}**`;
  return {
    words,
    strong,
    link(label, url) {
      if (!url) return strong(label);
      // An address in a link's name keeps some chats from making it a link.
      let name = label.replace(/:\/\//g, `:${NOTHING}//`);
      // And its brackets have to come in pairs.
      if (/[[\]]/.test(name.replace(/\[[^[\]]*\]/g, "")))
        name = name.replace(/\[/g, "(").replace(/\]/g, ")");
      return `[${words(name)}](${addressFor(url)})`;
    },
  };
}

/** Markdown as Power Chat, Mattermost and others read it in `{"text": …}`. */
export const MARKDOWN = markdown({ "&": "&amp;", "<": "&lt;", ">": "&gt;" });
export const DISCORD = markdown({ "&": "&", "<": "\\<", ">": "\\>" });

const slackSafe = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slackWords = (text: string) => slackSafe(quiet(text));

/**
 * Slack has no way to write a * that is one, so its messages go out with
 * formatting turned off; a link is no formatting there.
 */
export const SLACK: Dialect = {
  words: slackWords,
  strong: slackWords,
  link: (label, url) =>
    url
      ? `<${slackSafe(addressFor(url))}|${slackWords(label)}>`
      : slackWords(label),
};
