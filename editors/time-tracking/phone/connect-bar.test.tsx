// On a phone phone-sidebar.ts makes a bar of Connect's apps, which comes with
// our menu. Connect says nowhere how its sidebar is built, so this looks at
// that of the installed version: when it fails after an update, the bar needs
// another look on a phone.
import { ConnectSidebar } from "@powerhousedao/design-system/connect";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";

const VOID = /^(?:img|input|br|hr)$/;

/** Each element of `html`, with those it is in, from the outside in. */
function elements(html: string): string[][] {
  const open: string[] = [];
  const all: string[][] = [];
  for (const [tag, closes, name] of html.matchAll(/<(\/?)(\w+)[^>]*>/g)) {
    if (closes) open.pop();
    else {
      all.push([...open, tag]);
      if (!VOID.test(name) && !tag.endsWith("/>")) open.push(tag);
    }
  }
  return all;
}

const sidebar = elements(
  renderToString(
    <ConnectSidebar
      address={undefined}
      onClickSettings={undefined}
      onLogin={undefined}
      onDisconnect={undefined}
      // From 6.3.17 on some have it as a row above the page on a phone.
      {...{ phone: "top", phoneTitle: "Time" }}
    >
      <a href="/d/calendar">Calendar</a>
    </ConnectSidebar>,
  ),
);

it("has Connect's apps in a <nav>, two below what is marked as its sidebar", () => {
  const path = sidebar.find((one) => one.at(-1)?.startsWith("<nav"))!;
  expect(path).toHaveLength(3);
  expect(path[0]).toContain("data-connect-sidebar");
  const app = sidebar.find((one) => one.at(-1)?.includes("/d/calendar"))!;
  expect(app.slice(0, -1)).toEqual(path);
});

it.runIf(sidebar[0][0].includes("data-phone"))(
  "finds the name of the open app beside them, by what it opens",
  () => {
    const name = sidebar.find(
      (one) => one.length === 3 && /<button.*aria-expanded/.test(one[2]),
    );
    expect(name?.[2]).toContain("Time");
  },
);

it("goes by marks that the app sets", () => {
  const read = (file: string) =>
    readFileSync(join(import.meta.dirname, file), "utf8");
  const shared = read("phone-sidebar.ts");
  const code = shared.replace(/const STYLES = `[^]*?`;/, "");
  const styles = shared.slice(shared.indexOf("const STYLES = `"));
  const marks = styles.matchAll(/\[(data-app-[\w-]+)[\]=]/g);
  const menu =
    read("../components/phone-menu.tsx") + read("../components/app-shell.tsx");
  const names = new Set([...marks].map(([, name]) => name));
  expect(names).toContain("data-app-drawer");
  for (const name of names)
    expect(
      code.includes(`useMark("${name}"`) ||
        new RegExp(`\\s${name}[\\s=]`).test(menu),
      name,
    ).toBe(true);
});
