import { ambientRenownTokenProvider } from "@powerhousedao/reactor-browser";
import { generateId } from "document-model/core";
import { actions, addTransaction } from "document-models/account-transactions";
import { updateAccount } from "document-models/accounts";
import { changesTo } from "./drive.js";

interface Transfer {
  uniqueId: string;
  counterParty: string;
  value: string;
  token: string;
  txHash: string;
  blockNumber: number;
  datetime: string;
  direction: "INFLOW" | "OUTFLOW";
}

const QUERY = `query Transfers($address: String!, $fromBlock: Int) {
  operationsWalletTransfers(address: $address, fromBlock: $fromBlock) {
    uniqueId counterParty value token txHash blockNumber datetime direction
  }
}`;
/** Transactions that go to the server in one request. */
const BATCH = 100;

async function transfersOf(
  base: string | undefined,
  address: string,
  fromBlock: number,
): Promise<Transfer[]> {
  const token = await ambientRenownTokenProvider().catch(() => undefined);
  const response = await fetch(`${base ?? ""}/graphql`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query: QUERY, variables: { address, fromBlock } }),
  });
  const { data, errors } = (await response.json().catch(() => ({}))) as {
    data?: { operationsWalletTransfers: Transfer[] };
    errors?: { message: string }[];
  };
  if (!data)
    throw new Error(
      errors?.[0]?.message ?? `The server answered ${response.status}.`,
    );
  return data.operationsWalletTransfers;
}

/** What a transactions document already holds. */
export interface HeldTransactions {
  transactions: readonly {
    details: { uniqueId?: string | null; blockNumber?: number | null };
  }[];
}

/**
 * Adds a wallet's newer transfers to its transactions document; returns how
 * many. The server that keeps the drive reads them.
 */
export async function addNewTransfers(
  driveId: string,
  documentId: string,
  address: string,
  held?: HeldTransactions,
): Promise<number> {
  const { base, write } = changesTo(driveId);
  const details = held?.transactions.map((t) => t.details) ?? [];
  const known = new Set(details.map((d) => d.uniqueId));
  // The last block again: it can hold more than what was read of it.
  const from = Math.max(0, ...details.map((d) => d.blockNumber ?? 0));
  const added = (await transfersOf(base, address, from))
    .filter((transfer) => !known.has(transfer.uniqueId))
    .map(({ value, token, ...transfer }) =>
      addTransaction({
        ...transfer,
        id: generateId(),
        amount: { value, unit: token },
        token,
        accountingPeriod: transfer.datetime.slice(0, 4),
        budget: null,
      }),
    );
  for (let i = 0; i < added.length; i += BATCH)
    await write(documentId, added.slice(i, i + BATCH));
  return added.length;
}

/** Makes the transactions document of an account, and names it in the account's list. */
export async function createTransactions(
  driveId: string,
  accountsId: string,
  account: { id: string; account: string; name: string },
): Promise<string> {
  const { create, write } = changesTo(driveId);
  const documentId = await create(
    `${account.name} transactions`,
    "powerhouse/account-transactions",
  );
  await write(documentId, [
    actions.setAccount({
      id: account.id,
      account: account.account,
      name: account.name,
    }),
  ]);
  await write(accountsId, [
    updateAccount({ id: account.id, accountTransactionsId: documentId }),
  ]);
  return documentId;
}
