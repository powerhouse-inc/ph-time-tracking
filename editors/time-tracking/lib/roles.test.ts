import type {
  Member,
  WorkspaceState,
} from "document-models/timetracking-workspace";
import { expect, it } from "vitest";
import { isLastAdmin, managesIn } from "./roles.js";

const member = (id: string, more: Partial<Member>): Member => ({
  id,
  name: id,
  address: `0x${id}`,
  did: null,
  avatarUrl: null,
  role: "MEMBER",
  status: "ACTIVE",
  ...more,
});
const team = (...members: Member[]): WorkspaceState => ({
  name: "Studio",
  currency: null,
  members,
  clients: [],
  projects: [],
});

it("admins, managers and billing run the space; members and strangers don't", () => {
  const space = team(
    member("a", { role: "ADMIN" }),
    member("b", { role: "BILLING" }),
    member("c", {}),
    member("d", { role: "MANAGER", status: "ARCHIVED" }),
  );
  expect(
    ["0xA", "0xb", "0xc", "0xd", "0xe"].map((a) => managesIn(space, a)),
  ).toEqual([true, true, false, false, false]);
  expect(managesIn(space, undefined)).toBe(false);
});

it("a space without an admin can be run by anyone who may change it", () => {
  const orphaned = team(
    member("a", { role: "ADMIN", status: "ARCHIVED" }),
    member("b", { role: "ADMIN", address: null }),
  );
  expect(managesIn(orphaned, "0xc")).toBe(true);
});

it("knows its last admin", () => {
  const two = team(
    member("a", { role: "ADMIN" }),
    member("b", { role: "ADMIN" }),
  );
  expect(isLastAdmin(two, "a")).toBe(false);
  const one = team(member("a", { role: "ADMIN" }), member("c", {}));
  expect(isLastAdmin(one, "a")).toBe(true);
  expect(isLastAdmin(one, "c")).toBe(false);
});
