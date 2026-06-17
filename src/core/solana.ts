import { Connection, LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import type { RawAddressData } from "./screen";

// Max signatures Solana RPC returns in one call. Signatures come newest-first
// with no ascending option, so for accounts above this cap firstActive is a
// lower bound (see README "Limitations").
const SIGNATURE_CAP = 1000;

export function createConnection(apiKey: string): Connection {
  return new Connection(`https://solana-mainnet.g.alchemy.com/v2/${apiKey}`, "confirmed");
}

/** Fetch everything needed to screen one Solana address. */
export async function fetchSolana(
  connection: Connection,
  address: string,
): Promise<RawAddressData> {
  const pubkey = new PublicKey(address);

  const [lamports, accountInfo, signatures] = await Promise.all([
    connection.getBalance(pubkey),
    connection.getAccountInfo(pubkey),
    connection.getSignaturesForAddress(pubkey, { limit: SIGNATURE_CAP }),
  ]);

  const recentTimestamps = signatures
    .map((s) => s.blockTime)
    .filter((t): t is number => typeof t === "number")
    .map((t) => new Date(t * 1000).toISOString());

  return {
    address,
    chain: "solana",
    symbol: "SOL",
    // toFixed(9) is exact: a lamport is 1e-9 SOL.
    balance: (lamports / LAMPORTS_PER_SOL).toFixed(9),
    isContract: accountInfo?.executable ?? false,
    earliestTimestamps: [], // no cheap "oldest" query; derived from the window
    recentTimestamps,
    transferCount: signatures.length,
    capped: signatures.length >= SIGNATURE_CAP,
  };
}
