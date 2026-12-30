import { expect, it } from "vitest";
import {
  isUnanswered,
  NoAnswer,
  reasonOf,
  Refused,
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
  expect(reasonOf(answered(200, `Forbidden`))).toBe(`Forbidden`);
  expect(reasonOf(new Error(`No timer is running`))).toBe(
    `No timer is running`,
  );
});
