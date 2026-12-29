import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import TagsPage from "./tags.js";

const entry = {
  id: "e",
  description: "",
  projectId: null,
  start: "2026-12-29T09:00:00.000Z",
  billable: false,
  tags: ["late"],
};
const sheet = { timeZone: null, running: null, entries: [] };
const sheets = [
  { ...sheet, id: "logged", ownerAddress: "0xA", entries: [entry] },
  { ...sheet, id: "running", ownerAddress: "0xB", running: entry },
  { ...sheet, id: "without", ownerAddress: "0xC" },
];
const retagged: unknown[] = [];
vi.mock("../lib/space.js", () => ({
  useRows: () => [{ ...entry, sheetId: "logged", seconds: 60, amount: 0 }],
  useReadable: () => sheets,
  useRights: () => ({ manages: true }),
  useMayChangeAll: () => true,
  useLogOf:
    () =>
    ({ address }: { address: string }, id: string) => ({
      retag: (from: string, to?: string) =>
        retagged.push([address, id, from, to]),
    }),
}));
let save: (name: string) => unknown;
vi.mock("../components/ui.js", async (original) => ({
  ...(await original<object>()),
  InlineText: ({ onSave }: { onSave: typeof save }): ReactElement | null => {
    save = onSave;
    return null;
  },
}));

it("renames a tag on a timer that runs, too", async () => {
  renderToStaticMarkup(<TagsPage />);
  await save("evening");
  expect(retagged).toEqual([
    ["0xa", "logged", "late", "evening"],
    ["0xb", "running", "late", "evening"],
  ]);
});
