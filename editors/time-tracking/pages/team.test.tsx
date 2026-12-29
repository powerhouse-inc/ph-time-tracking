import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { FirstRun } from "../components/first-run.js";
import { SpaceProvider } from "../lib/space.js";
import type { Workspace } from "../lib/read.js";
import TeamPage from "./team.js";

const address = "0x" + "ab".repeat(20);
const other = "0x" + "cd".repeat(20);
const picture = "https://images.test/ada";

vi.mock("@powerhousedao/reactor-browser", () => ({
  useUser: () => ({ address, ens: { name: "ada.eth" } }),
}));
vi.mock("../data/drive-data.js", () => ({
  useDriveDocuments: () => [],
  useDriveWritable: () => true,
  useWriteConfirmed: () => true,
  useServerDrive: () => undefined,
}));
vi.mock("../lib/api.js", () => ({}));
vi.mock("../lib/read.js", () => ({ readSheets: () => [] }));
vi.mock("../lib/use-profiles.js", () => ({
  useNames: () =>
    new Map([
      [address, "Ada"],
      [other, null],
    ]),
  useProfileName: (wallet: string) => (wallet === address ? "Ada" : null),
  usePicture: (wallet: string) => (wallet === address ? picture : undefined),
}));

const defaults = { did: null, avatarUrl: null, weeklyHours: null };
const workspace: Workspace = {
  id: "w",
  name: "Studio",
  currency: "USD",
  clients: [],
  projects: [],
  members: [
    {
      ...defaults,
      id: "a",
      address,
      name: "Old",
      status: "ACTIVE",
      role: "ADMIN",
    },
    {
      ...defaults,
      id: "b",
      address: other,
      name: "Ben",
      status: "ACTIVE",
      role: "MEMBER",
    },
  ],
};

it("shows wallets as text, leaving only the manual name, roles and hours editable", () => {
  const html = renderToStaticMarkup(
    <SpaceProvider workspace={workspace}>
      <TeamPage />
    </SpaceProvider>,
  );
  const [form, table] = html.split("</form>");
  expect(form).toMatch(
    /aria-label="Wallet address".*required="".*<select.*disabled=""/,
  );
  expect(form).not.toContain('aria-label="Name"');
  expect(table).toContain(`>${address}</span>`);
  expect(table).not.toContain("Wallet address of");
  expect(table).toContain(">Ada</span>");
  expect(table).not.toContain("Name of Ada");
  expect(table).toContain("Name of Ben");
  expect(table).toContain("Role of Ada");
  expect(table).toContain("Hours a week of Ada");
  expect(table).toContain(`src="${picture}"`);
  expect(table).toMatch(/referrerpolicy="no-referrer"/i);
  expect(table).toContain(">B</span>");
});

it("prefills the first admin's name from Renown before ENS", () => {
  expect(renderToStaticMarkup(<FirstRun />)).toContain('value="Ada"');
});
