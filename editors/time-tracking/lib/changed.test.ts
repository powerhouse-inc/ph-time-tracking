import { expect, it } from "vitest";
import { changed, isEmpty } from "./changed.js";

it("keeps only what is different, and takes nothing for null", () => {
  const before = { name: "Web", tags: ["a"], clientId: undefined, rate: 5 };
  expect(
    changed(before, { name: "Web", tags: ["a", "b"], clientId: null, rate: 0 }),
  ).toEqual({ tags: ["a", "b"], rate: 0 });
  expect(isEmpty(changed(before, { ...before }))).toBe(true);
});
