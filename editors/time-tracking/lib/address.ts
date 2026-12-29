export const isAddress = (address: string) =>
  /^0x[0-9a-fA-F]{40}$/.test(address);

/** Whether two wallet addresses are the same: their letters' case carries no meaning. */
export const sameAddress = (
  a: string | null | undefined,
  b: string | null | undefined,
): boolean => !!a && !!b && a.toLowerCase() === b.toLowerCase();

export const shortAddress = (address: string): string =>
  `${address.slice(0, 6)}…${address.slice(-4)}`;

export function newAddress(
  value: string,
  members: readonly { address?: string | null; name: string }[],
): { address?: string; problem?: string } {
  const typed = value.trim();
  if (!typed) return {};
  if (!isAddress(typed))
    return { problem: "A wallet address is 0x and 40 letters or digits." };
  const known = members.find((m) => sameAddress(m.address, typed));
  return known
    ? { problem: `This is the address of ${known.name}.` }
    : { address: typed.toLowerCase() };
}
