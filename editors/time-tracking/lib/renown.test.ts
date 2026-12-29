import { afterEach, expect, it, vi } from "vitest";
import { profileName, readProfiles } from "./renown.js";

const base = "https://renown.test";
const endpoint = "https://reader.test/path/graphql/renown";
const address = "0x" + "ab".repeat(20);
const other = "0x" + "12".repeat(20);

afterEach(() => vi.unstubAllGlobals());

it("prefers the display name, then the handle, then a username that isn't an address", () => {
  const profile = { handle: "liberuum", username: "liberuum.eth" };
  expect(profileName({ ...profile, displayName: "Frank" })).toBe("Frank");
  expect(profileName({ ...profile, displayName: null })).toBe("liberuum");
  expect(profileName({ ...profile, handle: " " })).toBe("liberuum.eth");
  for (const username of [address, "0x9273...F1C5", "0xAB…cd", "0xAb..cd"])
    expect(profileName({ username })).toBeNull();
});

it("removes invisible characters and claimed suffixes, and never cuts a letter in half", () => {
  expect(profileName({ displayName: "  A\u202Eda\t \nL.\u200B (f1C5) " })).toBe(
    "Ada L.",
  );
  expect(profileName({ handle: "a".repeat(63) + "🙂" })).toBe("a".repeat(63));
  expect(profileName({ displayName: address, handle: "Frank" })).toBe("Frank");
});

it("reads profiles in one batch, with the uploaded picture first", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ endpoint }))
    .mockResolvedValueOnce(
      Response.json({
        data: {
          renownUsers: [
            {
              ethAddress: address.toUpperCase(),
              handle: "Ada",
              documentId: "a/b",
              avatar: "attachment://v1:0123456789abcdef",
              userImage: " https://images.test/ada ",
            },
          ],
        },
      }),
    );
  vi.stubGlobal("fetch", fetch);
  const profiles = await readProfiles(base, [address, other]);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenCalledWith(
    base + "/api/switchboard",
    expect.anything(),
  );
  expect(fetch).toHaveBeenCalledWith(
    endpoint,
    expect.objectContaining({
      method: "POST",
      body: expect.stringContaining(
        JSON.stringify({ ethAddresses: [address, other] }),
      ),
    }),
  );
  expect(profiles.get(address)).toEqual({
    name: "Ada",
    pictures: [
      "https://reader.test/path/api/@powerhousedao/renown-package/media/a%2Fb/avatar?v=0123456789ab",
      "https://images.test/ada",
    ],
  });
  expect(profiles.get(other)).toEqual({ name: null, pictures: [] });
});

it("falls back to Connect's profile call and ignores insecure pictures and address placeholders", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ endpoint }))
    .mockResolvedValueOnce(Response.json({ errors: [{}] }))
    .mockResolvedValueOnce(
      Response.json({
        profile: {
          displayName: "Frank",
          handle: "frank-ph",
          userImage: "http://images.test/frank",
        },
      }),
    )
    .mockResolvedValueOnce(
      Response.json({
        profile: {
          name: "0x9273...F1C5",
          username: "0x9273...F1C5",
          userImage: "https://images.test/2",
        },
      }),
    );
  vi.stubGlobal("fetch", fetch);
  const profiles = await readProfiles(base, [address, other]);
  expect(fetch).toHaveBeenCalledWith(
    base + "/api/profile",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ ethAddress: address }),
    }),
  );
  expect(profiles.get(address)).toEqual({ name: "Frank", pictures: [] });
  expect(profiles.get(other)).toEqual({
    name: null,
    pictures: ["https://images.test/2"],
  });
});

it("stops after the first failed fallback instead of reporting empty profiles", async () => {
  const fetch = vi.fn().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", fetch);
  await expect(readProfiles(base, [address, other])).rejects.toThrow();
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("never attributes a single profile to the wrong wallet", async () => {
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new Error("no directory"))
    .mockResolvedValueOnce(
      Response.json({ profile: { ethAddress: other, displayName: "Ada" } }),
    );
  vi.stubGlobal("fetch", fetch);
  await expect(readProfiles(base, [address])).rejects.toThrow(
    "different wallet",
  );
});

it("keeps the joiners that letters and emoji are written with, and no others", () => {
  for (const name of ["علی\u200Cرضا", "👩\u200D💻 Ada", "👩🏽\u200D🚀"])
    expect(profileName({ displayName: name })).toBe(name);
  expect(profileName({ displayName: "\u200DAda\u200C \u200D" })).toBe("Ada");
  expect(profileName({ displayName: "\u200D" })).toBeNull();
});
