import { expect, it, vi } from "vitest";
import { walletTransfers, wholeTokens } from "./wallets.js";

const ME = "0x00000000000000000000000000000000000000aA";
const OTHER = "0x00000000000000000000000000000000000000bb";
const transfer = (over: object) => ({
  uniqueId: "u",
  hash: "0x1",
  blockNum: "0x10",
  from: OTHER,
  to: ME.toLowerCase(),
  asset: "USDC",
  value: 1.5,
  rawContract: { value: "0x16e360", decimal: "0x6" },
  metadata: { blockTimestamp: "2026-12-01T00:00:00.000Z" },
  ...over,
});
const answer = (transfers: object[], pageKey?: string) =>
  Response.json({ result: { transfers, pageKey } });

it("keeps every digit of a large amount", () => {
  expect(wholeTokens("0x16e360", 6)).toBe("1.5");
  expect(wholeTokens("0x1", 18)).toBe("0.000000000000000001");
  expect(
    wholeTokens(`0x${(123456789n * 10n ** 18n + 1n).toString(16)}`, 18),
  ).toBe("123456789.000000000000000001");
  expect(wholeTokens("0x0", 6)).toBe("0");
});

it("reads both directions, page by page, each transfer once", async () => {
  const fetch = vi.fn((_url: unknown, init?: RequestInit) => {
    const [params] = (
      JSON.parse(init?.body as string) as {
        params: { toAddress?: string; pageKey?: string }[];
      }
    ).params;
    if (!params.toAddress)
      return Promise.resolve(
        answer([
          transfer({ uniqueId: "out", from: ME, to: OTHER, blockNum: "0x20" }),
        ]),
      );
    return Promise.resolve(
      params.pageKey
        ? answer([transfer({ uniqueId: "in" }), transfer({ uniqueId: "in2" })])
        : answer([transfer({ uniqueId: "in" })], "next"),
    );
  });
  const found = await walletTransfers(ME, 5, { key: "k", fetch });
  expect(found.map((t) => [t.uniqueId, t.direction, t.counterParty])).toEqual([
    ["in", "INFLOW", OTHER],
    ["in2", "INFLOW", OTHER],
    ["out", "OUTFLOW", OTHER],
  ]);
  expect(found[0]).toMatchObject({ value: "1.5", blockNumber: 16 });
});

it("says that the index failed, without the key", async () => {
  const fetch = () =>
    Promise.resolve(
      Response.json({ error: { message: "bad key s3cret" } }, { status: 401 }),
    );
  await expect(
    walletTransfers(ME, 0, { key: "s3cret", fetch }),
  ).rejects.toThrow(/\(401\)/);
  await expect(
    walletTransfers(ME, 0, { key: "s3cret", fetch }),
  ).rejects.not.toThrow(/s3cret/);
});
