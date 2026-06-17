import { useState, type FormEvent } from "react";
import type { ScreenResult } from "../core/types";
import { csvDownloadUrl, screenAddress } from "./api";

function fmtDate(iso: string | null): string {
  return iso
    ? new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";
}

/**
 * Native balances can be tiny dust (e.g. "0.000000000000000042") or large.
 * Show a compact, readable figure; the exact value stays in the CSV and the
 * tooltip.
 */
function fmtBalance(raw: string): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs < 1e-6 || abs >= 1e12) return n.toExponential(2); // dust or whales
  return n.toFixed(6).replace(/\.?0+$/, ""); // trim trailing zeros
}

const CHAIN_LABEL: Record<ScreenResult["chain"], string> = {
  ethereum: "Ethereum",
  solana: "Solana",
};

function accountLabel(r: ScreenResult): string {
  if (r.chain === "solana") return r.isContract ? "Program" : "Wallet";
  return r.isContract ? "Contract" : "Wallet · EOA";
}

function Tile({ label, value, title }: { label: string; value: string; title?: string }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <span className="tile-value" title={title}>
        {value}
      </span>
    </div>
  );
}

export function App() {
  const [address, setAddress] = useState("");
  const [result, setResult] = useState<ScreenResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      setResult(await screenAddress(address.trim()));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="accent-bar" />

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden />
          <span className="brand-name">elliptic</span>
          <span className="brand-sep" aria-hidden />
          <span className="brand-product">Address Screener</span>
        </div>
        <a className="topbar-link" href="https://www.elliptic.co" target="_blank" rel="noreferrer">
          elliptic.co ↗
        </a>
      </header>

      <main className="main">
        <section className="hero">
          <h1>Know exactly who you're dealing with.</h1>
          <p className="sub">
            Screen any Ethereum or Solana address for balance, account type, age,
            and on-chain activity.
          </p>

          <form className="search" onSubmit={onSubmit}>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ethereum (0x…) or Solana address"
              aria-label="Wallet or contract address"
              spellCheck={false}
              autoComplete="off"
            />
            <button type="submit" disabled={loading || !address.trim()}>
              {loading ? "Screening…" : "Screen"}
            </button>
          </form>

          {error && <p className="error">{error}</p>}
        </section>

        {result && (
          <section className="report">
            <div className="report-head">
              <div className="report-head-main">
                <span className="report-label">Screened address</span>
                <span className="report-address">{result.address}</span>
              </div>
              <div className="report-tags">
                <span className={`badge badge-chain badge-chain-${result.chain}`}>
                  {CHAIN_LABEL[result.chain]}
                </span>
                <span
                  className={`badge ${result.isContract ? "badge-contract" : "badge-wallet"}`}
                >
                  {accountLabel(result)}
                </span>
              </div>
            </div>

            <div className="tiles">
              <Tile
                label="Balance"
                value={`${fmtBalance(result.balance)} ${result.symbol}`}
                title={`${result.balance} ${result.symbol}`}
              />
              <Tile
                label="Transfers"
                value={`${result.totalTransfers.toLocaleString()}${result.capped ? "+" : ""}`}
              />
              <Tile label="First active" value={fmtDate(result.firstActive)} />
              <Tile label="Last active" value={fmtDate(result.lastActive)} />
            </div>

            {result.capped && (
              <p className="note">
                High activity — the transfer total is a lower bound.
              </p>
            )}

            <a className="download" href={csvDownloadUrl(result.address)}>
              Download CSV
            </a>
          </section>
        )}
      </main>

      <footer className="footer">
        Demo screening tool · data via Alchemy · Elliptic-inspired theme
      </footer>
    </div>
  );
}
