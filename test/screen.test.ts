import { describe, expect, it } from "vitest";
import { deriveScreen, isContractCode, type RawAddressData } from "../src/core/screen";
import { detectChain } from "../src/core/address";
import { toCsv } from "../src/core/csv";

const base: RawAddressData = {
  address: "0xabc",
  chain: "ethereum",
  symbol: "ETH",
  balance: "1.5",
  isContract: false,
  earliestTimestamps: [],
  recentTimestamps: [],
  transferCount: 0,
  capped: false,
};

describe("deriveScreen", () => {
  it("takes age from the oldest transfer and recency from the recent window", () => {
    const r = deriveScreen({
      ...base,
      earliestTimestamps: ["2020-01-01T00:00:00.000Z"],
      recentTimestamps: ["2022-12-31T00:00:00.000Z", "2021-05-01T00:00:00.000Z"],
      transferCount: 2,
    });
    expect(r.totalTransfers).toBe(2);
    expect(r.firstActive).toBe("2020-01-01T00:00:00.000Z");
    expect(r.lastActive).toBe("2022-12-31T00:00:00.000Z");
  });

  it("handles an unused address with no transfers", () => {
    const r = deriveScreen(base);
    expect(r.totalTransfers).toBe(0);
    expect(r.firstActive).toBeNull();
    expect(r.lastActive).toBeNull();
  });

  it("carries chain and symbol through", () => {
    const r = deriveScreen({ ...base, chain: "solana", symbol: "SOL" });
    expect(r.chain).toBe("solana");
    expect(r.symbol).toBe("SOL");
  });
});

describe("isContractCode", () => {
  it("treats empty code as an EOA", () => {
    expect(isContractCode("0x")).toBe(false);
  });
  it("treats an EIP-7702 delegation as an EOA, not a contract", () => {
    expect(isContractCode("0xef01005a7fc11397e9a8ad41bf10bf13f22b0a63f96f6d")).toBe(false);
  });
  it("treats real bytecode as a contract", () => {
    expect(isContractCode("0x60806040523480")).toBe(true);
  });
});

describe("detectChain", () => {
  it("recognises and checksums an Ethereum address", () => {
    const r = detectChain("0x52908400098527886e0f7030069857d2e4169ee7");
    expect(r.chain).toBe("ethereum");
    expect(r.address).toBe("0x52908400098527886E0F7030069857D2E4169EE7");
  });

  it("recognises a Solana address", () => {
    const r = detectChain("So11111111111111111111111111111111111111112");
    expect(r.chain).toBe("solana");
  });

  it("rejects input that is neither", () => {
    expect(() => detectChain("not-an-address")).toThrow();
  });
});

describe("toCsv", () => {
  it("emits a header row followed by data rows", () => {
    const csv = toCsv([
      {
        address: "0xabc",
        chain: "ethereum",
        symbol: "ETH",
        balance: "1.5",
        isContract: true,
        totalTransfers: 2,
        firstActive: "2020-01-01T00:00:00.000Z",
        lastActive: "2021-01-01T00:00:00.000Z",
        capped: false,
      },
    ]);
    const [header, row] = csv.trim().split("\n");
    expect(header).toBe(
      "address,chain,balance,is_contract,total_transfers,first_active,last_active",
    );
    expect(row).toContain("0xabc");
    expect(row).toContain("ethereum");
  });
});
