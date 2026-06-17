import { getAddress, isAddress } from "ethers";
import { PublicKey } from "@solana/web3.js";
import type { Chain } from "./types";

// Base58 alphabet, 32–44 chars — the shape of a Solana address. Excludes 0/O/I/l.
const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function isSolanaAddress(value: string): boolean {
  if (!BASE58.test(value)) return false;
  try {
    // PublicKey throws unless the input decodes to a 32-byte key.
    return new PublicKey(value).toBytes().length === 32;
  } catch {
    return false;
  }
}

/**
 * Detect which chain an address belongs to and normalise it. Throws on input
 * that is neither a valid Ethereum nor Solana address. Ethereum is checked
 * first (the `0x` prefix is unambiguous and not valid base58).
 */
export function detectChain(input: string): { chain: Chain; address: string } {
  const value = input.trim();
  if (isAddress(value)) return { chain: "ethereum", address: getAddress(value) };
  if (isSolanaAddress(value)) return { chain: "solana", address: value };
  throw new Error(`"${input}" is not a valid Ethereum or Solana address`);
}
