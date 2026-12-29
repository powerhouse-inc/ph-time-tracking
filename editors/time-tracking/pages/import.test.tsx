import type * as React from "react";
import type * as Runtime from "react/jsx-dev-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { Action } from "document-model";
import { connect } from "../data/connection.js";
import ImportPage from "./import.js";
import SettingsPage from "./settings.js";
import { MENU, mayOpen, pageAt } from "./list.js";

const me = { address: "0xa", name: "Ada" };
vi.mock("../lib/space.js", () => ({
  useWorkspace: () => ({
    id: "space",
    name: "Studio",
    currency: "USD",
    clients: [],
    projects: [],
    members: [{ ...me, status: "ACTIVE" }],
  }),
  useMe: () => me,
  useSheets: () => [],
}));
vi.mock("../data/drive-data.js", () => ({ useDriveWritable: () => true }));

let drop: (files: File[]) => void;
vi.mock("@powerhousedao/reactor-browser", () => ({
  useEditorFileDrop: ({ onFiles }: { onFiles: typeof drop }) => {
    drop = onFiles;
    return { dragProps: {} };
  },
  useSearchParams: () => ({}),
  useSetSearchParams: () => () => {},
}));

// Hold the page's state and button handlers between server renders.
let stage: unknown;
let page = false;
vi.mock("react", async (original) => {
  const react = await original<typeof React>();
  return {
    ...react,
    useState: (initial: unknown) => {
      if (!page) return react.useState(initial);
      page = false;
      return [
        stage,
        (value: unknown) => {
          stage = value;
        },
      ];
    },
  };
});
let submit: () => void;
let undo: () => void;
vi.mock("react/jsx-dev-runtime", async (original) => {
  const runtime = await original<typeof Runtime>();
  return {
    ...runtime,
    jsxDEV: (...args: Parameters<typeof runtime.jsxDEV>) => {
      const [type, props] = args;
      const button = props as {
        className?: string;
        onClick: () => void;
        children: unknown;
      };
      if (type === "button" && button.children === "Undo")
        undo = button.onClick;
      if (type === "button" && button.className?.includes("tt-btn-primary"))
        submit = button.onClick;
      return runtime.jsxDEV(...args);
    },
  };
});

function draw() {
  page = true;
  return renderToStaticMarkup(<ImportPage />);
}

it("opens only from Settings with control of the team", () => {
  const page = pageAt("/import")!;
  expect(page.name).toBe("Import from Toggl");
  expect(mayOpen(page, { controls: false, manages: true })).toBe(false);
  expect(MENU.flatMap((group) => group.pages)).not.toContain(page);
  expect(renderToStaticMarkup(<SettingsPage />)).toContain(
    'href="?page=import"',
  );
});

it("draws the choice, checks a dropped file locally and imports on request", async () => {
  stage = undefined;
  const writes: Action[] = [];
  const close = connect({
    documents: () => Promise.resolve([]),
    held: () => [],
    create: () => Promise.resolve("sheet"),
    write: (_, actions) => {
      writes.push(...actions);
      return Promise.resolve();
    },
  });
  try {
    expect(draw()).toContain("Choose files");
    const text =
      "User,Email,Start date,Start time,Duration,Description\nOther,other@example.com,2025-11-18,11:30,1:00,Meeting\nbad";
    drop([new File([text], "work.csv")]);
    await vi.waitFor(() => expect(draw()).toContain("Check your time"));
    const html = draw();
    expect(html).toContain("other@example.com");
    expect(html).toContain('value="0xa" selected="">Ada');
    expect(html).toContain("work.csv, line 3");
    expect(html).toContain("Meeting");
    expect(html).toContain("Import 1 entry");
    expect(writes).toEqual([]);
    submit();
    expect(draw()).toContain('role="status"');
    await vi.waitFor(() =>
      expect(draw()).toContain("Imported 1 entry for 1 person"),
    );
    expect(draw()).toContain("Undo");
    expect(draw()).toContain("?page=reports");
    expect(writes.map((action) => action.type)).toEqual([
      "SET_OWNER",
      "ADD_ENTRIES",
    ]);
    expect(JSON.stringify(writes)).not.toContain("other@example.com");
    undo();
    await vi.waitFor(() => expect(draw()).toContain("Choose files"));
    expect(writes.at(-1)?.type).toBe("DELETE_ENTRIES");
  } finally {
    close();
  }
});

it("limits the preview and folds long lists in a large export", async () => {
  stage = undefined;
  draw();
  const text =
    "User,Email,Start date,Start time,Duration,Description,Project,Client,Tags\n" +
    Array.from(
      { length: 20000 },
      (_, i) =>
        `Ada,ada@example.com,2025-11-18,11:30,1:00,Meeting ${i},Site ${i % 50},Acme,"ux, ui"`,
    ).join("\n") +
    "\n" +
    "bad\n".repeat(500);
  drop([new File([text], "year.csv")]);
  await vi.waitFor(() => expect(stage).toBeDefined());
  const html = draw();
  expect(html).toContain("Import 20,000 entries");
  expect(html.match(/Meeting \d+/g)).toHaveLength(3);
  expect(html.match(/year.csv, line/g)).toHaveLength(10);
  expect(html).toContain("New projects · 50");
  expect(html).not.toContain("Site 49");
});
