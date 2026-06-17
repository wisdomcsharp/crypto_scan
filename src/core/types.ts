export type Chain = "ethereum" | "solana";

/** The screening profile for a single address. */
export interface ScreenResult {
  /** Address that was screened (EIP-55 checksummed for Ethereum). */
  address: string;
  /** Which chain the address belongs to. */
  chain: Chain;
  /** Native-asset ticker for the balance ("ETH" or "SOL"). */
  symbol: string;
  /** Native balance, formatted at full precision (e.g. "1.2345"). */
  balance: string;
  /** True if the address holds executable code (EVM contract / Solana program). */
  isContract: boolean;
  /** Number of transfers/signatures seen within the fetched window. */
  totalTransfers: number;
  /** ISO-8601 timestamp of the earliest activity, or null if unused. */
  firstActive: string | null;
  /** ISO-8601 timestamp of the most recent activity, or null. */
  lastActive: string | null;
  /**
   * True when the address has more activity than the fetch cap, so
   * totalTransfers is a lower bound. (For Ethereum the dates stay exact; for
   * Solana firstActive is also a lower bound — see core/solana.ts.)
   */
  capped: boolean;
}

/** CSV column order. Keep in sync with core/csv.ts toCsvRow(). */
export const CSV_COLUMNS = [
  "address",
  "chain",
  "balance",
  "is_contract",
  "total_transfers",
  "first_active",
  "last_active",
] as const;
