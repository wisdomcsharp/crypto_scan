import { detectChain } from "./address";
import { createAlchemy, fetchEthereum } from "./ethereum";
import { createConnection, fetchSolana } from "./solana";
import { deriveScreen } from "./screen";
import type { ScreenResult } from "./types";

/**
 * Build a screener bound to a single Alchemy key (which works for both the
 * Ethereum and Solana endpoints). Clients are created once and reused.
 */
export function createScreener(apiKey: string) {
  const alchemy = createAlchemy(apiKey);
  const connection = createConnection(apiKey);

  return {
    /** Detect the address's chain, fetch its data, and derive its profile. */
    async screen(input: string): Promise<ScreenResult> {
      const { chain, address } = detectChain(input);
      const raw =
        chain === "ethereum"
          ? await fetchEthereum(alchemy, address)
          : await fetchSolana(connection, address);
      return deriveScreen(raw);
    },
  };
}
