# Address Screener

Screen a crypto wallet address and export a CSV of signals useful for triaging
it. Auto-detects **Ethereum** and **Solana** addresses. Ships as a **CLI** (the
core deliverable) plus a small **React web UI** that reuses the same logic.

```
address, chain, balance, is_contract, total_transfers, first_active, last_active
```

## Why these columns

These form a compact, chain-agnostic behavioural profile for screening:

| Column | Signal it gives |
| --- | --- |
| `balance` | Native holdings (ETH or SOL). |
| `chain` | Which network the address is on (disambiguates the others). |
| `is_contract` | Wallet vs. executable code — an EVM contract or a Solana program. Changes how you read everything else. EIP-7702-delegated EOAs are treated as wallets. |
| `total_transfers` | Activity level; very high churn can hint at automation or mixing. |
| `first_active` | Address age — funds moving through a fresh address is a classic risk flag. |
| `last_active` | Dormant vs. recently active. |

## Setup

```bash
npm install
cp .env.example .env   # then paste your Alchemy app key
```

One Alchemy app key covers both the Ethereum and Solana endpoints. Get a free
key at <https://dashboard.alchemy.com>. The key is read server-side only and is
**never** shipped to the browser.

## Usage

**CLI** — print to stdout or write a file (chain is auto-detected):

```bash
npm run cli -- 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045          # Ethereum
npm run cli -- 7YhmjmkGPytG5kf62aRqUtH8Gk6WvQY7E26L4eE46VLr        # Solana
npm run cli -- 0xAddr SoAddr --out screen.csv                      # mixed, to a file
```

**Web UI** — runs the API + Vite dev server together:

```bash
npm run dev
# open http://localhost:5173
```

**Tests / type-check:**

```bash
npm test
npm run typecheck
```

## How it works

```
            CLI ─┐                          ┌─ ethereum.ts (Alchemy SDK)
                 ├─► core/screener.ts ──────┤
browser ─► API ─┘   (detect chain →         └─ solana.ts   (@solana/web3.js)
                     fetch → deriveScreen → CSV)
```

- `src/core` — framework-agnostic logic. `screener.ts` detects the chain and
  dispatches; `ethereum.ts` / `solana.ts` do the I/O; `screen.ts`, `csv.ts`,
  `address.ts` are pure and unit-tested.
- `src/cli.ts` — the brief's deliverable: address(es) in, CSV out.
- `src/server.ts` — thin Express wrapper exposing `GET /api/screen`; holds the
  key so the browser never sees it.
- `src/web` — Vite + React UI that calls `/api/screen` (proxied in dev).

## Design decisions

- **Alchemy** for both chains: one key, one typed SDK for EVM and a standard
  Solana RPC endpoint — balance, account type, and activity from few calls.
- **Chain detection** is unambiguous: `0x…` is a valid EVM address but not valid
  base58, so Ethereum is checked first and Solana validated via `PublicKey`.
- **Ethereum dates are exact**: both the oldest and newest transfers are
  fetched, so `first_active` and `last_active` are exact; only the raw count is
  bounded.
- **EIP-7702 aware:** a delegated EOA carries code but is still a wallet, so
  `is_contract` ignores the `0xef0100…` delegation indicator.
- **Pure core / impure edge** split keeps the valuable logic testable without
  mocking the network.

## Limitations / TODO

- **Pagination:** we fetch up to 1,000 transfers (ETH, per direction) / 1,000
  signatures (Solana) and set a `capped` flag instead of looping. Above that,
  `total_transfers` is a lower bound.
- **Solana age:** signatures only come newest-first, so for accounts with
  > 1,000 signatures `first_active` is a lower bound (ETH age stays exact). A
  fuller fix would page backwards with the `before` cursor.
- **Higher-value screening signals** to add next: sanctions/OFAC-list and known
  mixer (e.g. Tornado Cash) exposure, distinct-counterparty / token counts, and
  Etherscan address labels (exchange / contract tags).
- **Mainnet only**, native balances only (no token holdings). No caching or
  rate-limit backoff; fine for ad-hoc single-address screening.
```
