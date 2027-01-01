import { expect, it, vi } from "vitest";
import {
  gateVerdict,
  inWords,
  isUnanswered,
  NoAnswer,
  readAnswer,
  reasonOf,
  Refused,
  VIEW_ONLY,
  wasRefused,
} from "./access.js";

const answered = (status: number, message?: string) =>
  Object.assign(new Error(`GraphQL error (code ${status}): and much more`), {
    response: { status, ...(message && { errors: [{ message }] }) },
  });
const refusedLater = new Error("Entry not found", {
  cause: new Refused(`Entry not found`),
});

it.each([
  ["a lost connection", new TypeError("Failed to fetch"), true, false],
  [
    "the same, passed on",
    new Error("x", { cause: new NoAnswer() }),
    true,
    false,
  ],
  ["a server that restarts", answered(502), true, false],
  ["an ended session", answered(401, "Not signed in"), false, false],
  ["a missing right", answered(200, "Forbidden"), false, true],
  ["a refusal by the document", new Refused("Entry not found"), false, true],
  ["the same, passed on", refusedLater, false, false],
])("tells %s from the others", (_, error, unanswered, refused) => {
  expect([isUnanswered(error), wasRefused(error)]).toEqual([
    unanswered,
    refused,
  ]);
});

it("says why in plain words", () => {
  expect(reasonOf(new TypeError(`Load failed`))).toMatch(/^No connection\./);
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(reasonOf(answered(200, `Forbidden`))).toBe(
    `We couldn’t save your change. You don’t have access to it.`,
  );
  expect(reasonOf(answered(401, `Not signed in`), `add this person`)).toBe(
    `We couldn’t add this person. Please sign in again.`,
  );
  expect(reasonOf(new Refused(`No timer is running`))).toBe(
    `No timer is running any more.`,
  );
  expect(reasonOf(new Error(VIEW_ONLY))).toBe(VIEW_ONLY);
  // What webhooks and others get from here isn't for people yet either.
  for (const { error } of [
    readAnswer(502, null),
    readAnswer(200, { errors: [{}] }),
  ])
    expect(inWords(error, `load the webhooks`)).toMatch(
      /^We couldn’t load the webhooks\. Please try again/,
    );
});

it("asks for a new sign-in when it has run out, and for an admin only when one can help", () => {
  const me = "0x01";
  expect(gateVerdict({ kind: "anonymous" }, undefined)).toEqual({
    kind: "anonymous",
  });
  expect(gateVerdict({ kind: "anonymous" }, me)).toEqual({ kind: "ended" });
  expect(gateVerdict({ kind: "unauthorized" }, me)).toEqual({
    kind: "unauthorized",
    address: me,
  });
});
