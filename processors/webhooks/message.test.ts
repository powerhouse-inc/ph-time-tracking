import { expect, it } from "vitest";
import { bodyOf } from "./message.js";
import type { EntryNews } from "./news.js";

const news: EntryNews = {
  event: "TIMER_STOPPED",
  at: "2026-12-29T15:09:00.000Z",
  space: { id: "space", name: "Northwind" },
  actor: { name: "Ben", through: null },
  person: { name: "Ben", isActor: true },
  entry: {
    id: "one",
    description: "Fix [the] cart",
    project: { name: "Web shop", color: "#e57cd8" },
    client: "Aurora",
    start: "2026-12-29T14:00:00.000Z",
    end: "2026-12-29T15:09:00.000Z",
    seconds: 4140,
    billable: true,
    tags: ["design", "late"],
  },
  before: null,
  isDiscarded: false,
  timeZone: "Europe/Berlin",
};
const sent = (given: EntryNews, host: string, path: string) =>
  JSON.parse(
    bodyOf({ is: "news", news: given }, "1", {
      form: "CHAT",
      host,
      path,
      appUrl: "https://app.example/d/time",
    }),
  );
const powerChat = `/webhooks/${"a".repeat(32)}`;

it("gives Power Chat a card with the state, the project and the tags as marks", () => {
  const { card } = sent(news, "chat.example", powerChat);
  expect(card).toEqual({
    line: [
      { strong: "Ben" },
      " worked ",
      { strong: "1:09:00" },
      " on ",
      { link: "Fix [the] cart", url: "https://app.example/d/time" },
    ],
    facts: [
      {
        name: "Status",
        value: [{ mark: "Tracked", icon: "COMPLETED", color: "#55cd83" }],
      },
      { name: "Project", value: [{ mark: "Web shop", color: "#e57cd8" }] },
      { name: "Client", value: ["Aurora"] },
      { name: "Time", value: ["Tue, Dec 29, 15:00–16:09"] },
      { name: "Worked", value: [{ strong: "1:09:00" }] },
      { name: "Tags", value: [{ mark: "design" }, { mark: "late" }] },
      { name: "Billable", value: ["Yes"] },
    ],
    quotes: [],
    open: { name: "Open Time Tracking", url: "https://app.example/d/time" },
  });
});

it("shows a moved project in its colour, and a discarded timer as gone", () => {
  const changed = sent(
    {
      ...news,
      event: "ENTRY_CHANGED",
      before: { ...news.entry, project: null },
    },
    "chat.example",
    powerChat,
  );
  expect(changed.card.line.slice(-2)).toEqual([
    "project No project → ",
    { mark: "Web shop", color: "#e57cd8" },
  ]);
  const { card } = sent(
    { ...news, isDiscarded: true },
    "chat.example",
    powerChat,
  );
  expect(card.facts[0].value[0]).toMatchObject({ mark: "Discarded" });
});

it("says the same to other chats in two lines", () => {
  const { text, card } = sent(news, "hooks.slack.com", "/services/1");
  expect(card).toBeUndefined();
  expect(text.split("\n")[1]).toBe(
    "Web shop · Aurora · Tue, Dec 29, 15:00–16:09 · design, late · Billable",
  );
});

it("lets people's words make no heading or list, and leaves the address of a link alone", () => {
  const second = (name: string, host: string) => {
    const project = { name, color: "#e57cd8" };
    const given = { ...news, entry: { ...news.entry, project } };
    return (sent(given, host, "/x").text ?? sent(given, host, "/x").content)
      .split("\n")[1]
      .split(" · ")[0] as string;
  };
  for (const host of ["chat.example", "discord.com"]) {
    expect(second("# Relaunch", host)).toBe("\\# Relaunch");
    expect(second("- Internal", host)).toBe("\\- Internal");
    expect(second("1. Plan", host)).toBe("1\\. Plan");
    for (const plain of ["#1 shop", "-5 degrees", "1.5 days", "2026"])
      expect(second(plain, host)).toBe(plain);
  }
  expect(second("# Relaunch", "hooks.slack.com")).toBe("# Relaunch");
  const { text } = JSON.parse(
    bodyOf({ is: "news", news }, "1", {
      form: "CHAT",
      host: "hooks.slack.com",
      path: "/services/x",
      appUrl: "https://app.example/@team/time?a=1&b=2",
    }),
  );
  expect(text).toContain("<https://app.example/@team/time?a=1&amp;b=2|");
});
