import type { Chain, ScreenResult } from "./types";

/**
 * Chain-agnostic, provider-shaped data for one address. Each chain's client
 * populates this; the derivation below stays pure and unit-testable.
 */
export interface RawAddressData {
  address: string;
  chain: Chain;
  symbol: string;
  balance: string;
  isContract: boolean;
  /** ISO-8601 timestamps of the oldest activity seen (for exact age). */
  earliestTimestamps: string[];
  /** ISO-8601 timestamps of the most recent activity window. */
  recentTimestamps: string[];
  /** Transfers/signatures counted in the recent window (lower bound if capped). */
  transferCount: number;
  /** True when the address has more activity than the fetch cap. */
  capped: boolean;
}

// EIP-7702 (Pectra, 2025): an EOA may delegate to code via a `0xef0100<addr>`
// indicator. Such an account still has a private key — it's a wallet, not a
// deployed contract — so we don't classify it as a contract.
const EIP7702_DELEGATION_PREFIX = "0xef0100";

export function isContractCode(code: string): boolean {
  if (code === "0x") return false;
  if (code.startsWith(EIP7702_DELEGATION_PREFIX)) return false;
  return true;
}

/** Turn raw provider data into the screening profile. Pure — no I/O. */
export function deriveScreen(raw: RawAddressData): ScreenResult {
  const all = [...raw.earliestTimestamps, ...raw.recentTimestamps]
    .map((t) => Date.parse(t))
    .filter(Number.isFinite);
  const recent = raw.recentTimestamps
    .map((t) => Date.parse(t))
    .filter(Number.isFinite);

  return {
    address: raw.address,
    chain: raw.chain,
    symbol: raw.symbol,
    balance: raw.balance,
    isContract: raw.isContract,
    totalTransfers: raw.transferCount,
    firstActive: all.length ? new Date(Math.min(...all)).toISOString() : null,
    lastActive: recent.length ? new Date(Math.max(...recent)).toISOString() : null,
    capped: raw.capped,
  };
}
