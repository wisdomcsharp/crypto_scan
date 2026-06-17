import {
  Alchemy,
  AssetTransfersCategory,
  Network,
  SortingOrder,
  Utils,
} from "alchemy-sdk";
import { isContractCode, type RawAddressData } from "./screen";

// All value-bearing transfer types on mainnet.
const CATEGORIES = [
  AssetTransfersCategory.EXTERNAL,
  AssetTransfersCategory.INTERNAL,
  AssetTransfersCategory.ERC20,
  AssetTransfersCategory.ERC721,
  AssetTransfersCategory.ERC1155,
];

// Alchemy's per-call maximum. We fetch one recent page per direction and flag
// `capped` rather than paginating unbounded (see README "Limitations").
const TRANSFER_CAP = 1000;

export function createAlchemy(apiKey: string): Alchemy {
  return new Alchemy({ apiKey, network: Network.ETH_MAINNET });
}

type Direction = { toAddress: string } | { fromAddress: string };

// withMetadata: true is inline (a literal) so the SDK returns the
// metadata-bearing overload, whose transfers carry .metadata.blockTimestamp.
function getTransfers(
  alchemy: Alchemy,
  direction: Direction,
  order: SortingOrder,
  maxCount: number,
) {
  return alchemy.core.getAssetTransfers({
    ...direction,
    category: CATEGORIES,
    order,
    withMetadata: true,
    maxCount,
  });
}

/**
 * Fetch everything needed to screen one Ethereum address. We query both
 * directions twice: a recent window (newest-first, for last-active + count) and
 * the single oldest transfer (for exact age). Only the raw count is truncated
 * for very busy addresses — both dates stay exact.
 */
export async function fetchEthereum(
  alchemy: Alchemy,
  address: string,
): Promise<RawAddressData> {
  const [balanceWei, code, recentIn, recentOut, firstIn, firstOut] =
    await Promise.all([
      alchemy.core.getBalance(address),
      alchemy.core.getCode(address),
      getTransfers(alchemy, { toAddress: address }, SortingOrder.DESCENDING, TRANSFER_CAP),
      getTransfers(alchemy, { fromAddress: address }, SortingOrder.DESCENDING, TRANSFER_CAP),
      getTransfers(alchemy, { toAddress: address }, SortingOrder.ASCENDING, 1),
      getTransfers(alchemy, { fromAddress: address }, SortingOrder.ASCENDING, 1),
    ]);

  const timestampsOf = (
    responses: { transfers: { metadata: { blockTimestamp: string } }[] }[],
  ) =>
    responses
      .flatMap((r) => r.transfers)
      .map((t) => t.metadata?.blockTimestamp)
      .filter((ts): ts is string => Boolean(ts));

  return {
    address,
    chain: "ethereum",
    symbol: "ETH",
    balance: Utils.formatEther(balanceWei),
    isContract: isContractCode(code),
    earliestTimestamps: timestampsOf([firstIn, firstOut]),
    recentTimestamps: timestampsOf([recentIn, recentOut]),
    transferCount: recentIn.transfers.length + recentOut.transfers.length,
    capped: Boolean(recentIn.pageKey) || Boolean(recentOut.pageKey),
  };
}
