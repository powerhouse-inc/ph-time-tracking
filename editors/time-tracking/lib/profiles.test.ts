import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Profiles } from "./profiles.js";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const tick = (ms = 50) => vi.advanceTimersByTimeAsync(ms);
const found = new Map([["a", { name: "Ada", pictures: ["upload", "url"] }]]);

it("gathers watchers, skips those gone and asks for at most 100 at once", async () => {
  const read = vi.fn(
    async (addresses: string[]) =>
      new Map(addresses.map((a) => [a, { name: a, pictures: [] }])),
  );
  const store = new Profiles(read);
  store.setVisible(true);
  store.watch(["gone"], vi.fn())();
  store.watch(["0"], vi.fn());
  store.watch(
    Array.from({ length: 101 }, (_, i) => String(i)),
    vi.fn(),
  );
  await tick();
  expect(read.mock.calls.map(([batch]) => batch.length)).toEqual([100, 1]);
  expect(store.names.get("100")).toBe("100");
  await tick(299_000);
  expect(read).toHaveBeenCalledTimes(2);
  await tick(2000);
  expect(read).toHaveBeenCalledTimes(4);
});

it("shows the name before the picture, tries each url and keeps both through an outage", async () => {
  const ready = Promise.withResolvers<string>();
  const load = vi.fn(async (url: string) => {
    if (url === "upload") throw new Error("gone");
    return ready.promise;
  });
  const read = vi
    .fn()
    .mockResolvedValueOnce(found)
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(new Map([["a", { name: "New", pictures: [] }]]));
  const store = new Profiles(read, load);
  store.setVisible(true);
  const changed = vi.fn();
  store.watch(["a"], changed);
  await tick();
  expect(store.names.get("a")).toBe("Ada");
  expect(store.url("a")).toBeUndefined();
  expect(load.mock.calls.map(([url]) => url)).toEqual(["upload", "url"]);
  ready.resolve("loaded");
  await tick();
  expect(store.url("a")).toBe("url");
  changed.mockClear();
  await tick(301_000);
  expect(read).toHaveBeenCalledTimes(2);
  expect(changed).not.toHaveBeenCalled();
  expect(store.names.get("a")).toBe("Ada");
  expect(store.url("a")).toBe("url");
  await tick(31_000);
  expect(store.names.get("a")).toBe("New");
  expect(store.url("a")).toBeUndefined();
});

it("pauses while hidden, asks on return, and retries pictures that failed", async () => {
  const read = vi.fn(async () => found);
  const load = vi
    .fn()
    .mockRejectedValueOnce(new Error())
    .mockRejectedValueOnce(new Error())
    .mockResolvedValue("loaded");
  const store = new Profiles(read, load);
  store.setVisible(true);
  const leave = store.watch(["a"], vi.fn());
  store.setVisible(false);
  await tick(600_000);
  expect(read).not.toHaveBeenCalled();
  store.setVisible(true);
  await tick();
  expect(store.url("a")).toBeUndefined();
  await tick(31_000);
  expect(store.url("a")).toBe("upload");
  store.setVisible(false);
  await tick(600_000);
  expect(read).toHaveBeenCalledTimes(2);
  store.setVisible(true);
  await tick();
  expect(read).toHaveBeenCalledTimes(3);
  leave();
  await tick(600_000);
  expect(read).toHaveBeenCalledTimes(3);
});

it("ignores an answer that arrives after hiding, even when the tab is visible again", async () => {
  const late = Promise.withResolvers<typeof found>();
  const load = vi.fn();
  const read = vi
    .fn()
    .mockReturnValueOnce(late.promise)
    .mockResolvedValueOnce(new Map([["a", { name: "New", pictures: [] }]]));
  const store = new Profiles(read, load);
  store.watch(["a"], vi.fn());
  store.setVisible(true);
  await tick();
  store.setVisible(false);
  store.setVisible(true);
  await tick();
  late.resolve(found);
  await tick();
  expect(load).not.toHaveBeenCalled();
  expect(store.names.get("a")).toBe("New");
});

it("doesn't lose an answer if the address field changes while looking it up", async () => {
  const pending = Promise.withResolvers<typeof found>();
  const store = new Profiles(
    () => pending.promise,
    async () => "loaded",
  );
  store.setVisible(true);
  const leave = store.watch(["a"], vi.fn());
  await tick();
  leave();
  pending.resolve(found);
  await tick();
  store.watch(["a"], vi.fn());
  await tick();
  expect(store.names.get("a")).toBe("Ada");
});
