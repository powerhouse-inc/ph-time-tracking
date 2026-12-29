import { expect, it } from "vitest";
import { APP_ICON, isIconDue } from "./app-icon.js";

it("is given to a drive without a picture or with an older one of ours, never over somebody's own", () => {
  expect([null, undefined, " "].every(isIconDue)).toBe(true);
  expect(isIconDue(`${APP_ICON} older`)).toBe(true);
  expect(isIconDue(APP_ICON)).toBe(false);
  expect(isIconDue("https://example.org/logo.png")).toBe(false);
});
