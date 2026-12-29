/** What went in and out of an Ethereum wallet, as Alchemy's index tells it. */

/** The tokens the finance reports follow, beside ETH itself. */
const TOKENS = {
  USDC: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
  USDT: "0xdac17f958d2ee523a2206206994597c13d831ec7",
  USDS: "0xdc035d45d973e3ec169d2276ddab16f1e407384f",
  SUSDS: "0xa3931d71877c0e7a3148cb7eb4463524fec27fbd",
  DAI: "0x6b175474e89094c44da98b954eedeac495271d0f",
  MKR: "0x9f8f72aa9304c8b593d555f12ef6589cc3a579a2",
  SKY: "0x56072c95faa701256059aa122697b133aded9279",
  SPK: "0xc20059e0317de91738d13af027dfc4a50781b066",
  WETH: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  EURe: "0x3231cb76718cdef2155fc47b5286d82e6eda273f",
};
const PAGE = 1000;
/** Enough for years of a team's wallet; a wallet with more is read up to here. */
const MOST_PAGES = 10;

export interface WalletTransfer {
  uniqueId: string;
  counterParty: string;
  value: string;
  token: string;
  txHash: string;
  blockNumber: number;
  datetime: string;
  direction: "INFLOW" | "OUTFLOW";
}

interface Transfer {
  uniqueId: string;
  hash: string;
  blockNum: string;
  from: string;
  to: string | null;
  asset: string | null;
  value: number | null;
  rawContract: { value: string | null; decimal: string | null };
  metadata: { blockTimestamp: string };
}

/** The amount in whole tokens, from the exact number of the smallest unit. */
export function wholeTokens(raw: string, decimals: number): string {
  const digits = BigInt(raw)
    .toString()
    .padStart(decimals + 1, "0");
  const cut = digits.length - decimals;
  const rest = digits.slice(cut).replace(/0+$/, "");
  return digits.slice(0, cut) + (rest && `.${rest}`);
}

/** Every transfer of a wallet from a block on, oldest first. */
export async function walletTransfers(
  address: string,
  fromBlock: number,
  { key, fetch: ask = fetch }: { key: string; fetch?: typeof globalThis.fetch },
): Promise<WalletTransfer[]> {
  const read = async (side: "fromAddress" | "toAddress") => {
    const transfers: Transfer[] = [];
    let pageKey: string | undefined;
    for (let page = 0; page < MOST_PAGES; page++) {
      const response = await ask(
        `https://eth-mainnet.g.alchemy.com/v2/${key}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: AbortSignal.timeout(20_000),
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "alchemy_getAssetTransfers",
            params: [
              {
                fromBlock: `0x${fromBlock.toString(16)}`,
                [side]: address,
                category: ["external", "erc20"],
                contractAddresses: Object.values(TOKENS),
                excludeZeroValue: true,
                withMetadata: true,
                maxCount: `0x${PAGE.toString(16)}`,
                ...(pageKey ? { pageKey } : {}),
              },
            ],
          }),
        },
      );
      const answer = (await response.json().catch(() => null)) as {
        result?: { transfers: Transfer[]; pageKey?: string };
      } | null;
      // Its own message is left out: it can hold the key.
      if (!answer?.result)
        throw new Error(
          `The wallet index answered with an error (${response.status}). Try again later.`,
        );
      transfers.push(...answer.result.transfers);
      pageKey = answer.result.pageKey;
      if (!pageKey) break;
    }
    return transfers;
  };

  const seen = new Map<string, Transfer>();
  for (const transfer of (
    await Promise.all([read("fromAddress"), read("toAddress")])
  ).flat())
    seen.set(transfer.uniqueId, transfer);

  return [...seen.values()]
    .map((transfer): WalletTransfer => {
      const came = transfer.to?.toLowerCase() === address.toLowerCase();
      const { value, decimal } = transfer.rawContract;
      return {
        uniqueId: transfer.uniqueId,
        counterParty: (came ? transfer.from : transfer.to) ?? transfer.from,
        value:
          value && decimal
            ? wholeTokens(value, Number(decimal))
            : `${transfer.value ?? 0}`,
        token: transfer.asset ?? "ETH",
        txHash: transfer.hash,
        blockNumber: Number(transfer.blockNum),
        datetime: transfer.metadata.blockTimestamp,
        direction: came ? "INFLOW" : "OUTFLOW",
      };
    })
    .sort((a, b) => a.blockNumber - b.blockNumber);
}
