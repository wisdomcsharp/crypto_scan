import { CSV_COLUMNS } from "./types";
import type { ScreenResult } from "./types";

/** Quote a field if it contains a comma, quote, or newline (RFC 4180). */
function escapeCsv(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function toCsvRow(r: ScreenResult): Record<(typeof CSV_COLUMNS)[number], string> {
  return {
    address: r.address,
    chain: r.chain,
    balance: r.balance,
    is_contract: String(r.isContract),
    total_transfers: String(r.totalTransfers),
    first_active: r.firstActive ?? "",
    last_active: r.lastActive ?? "",
  };
}

/** Render one or more screening results as a CSV document (with header). */
export function toCsv(results: ScreenResult[]): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const result of results) {
    const row = toCsvRow(result);
    lines.push(CSV_COLUMNS.map((col) => escapeCsv(row[col])).join(","));
  }
  return lines.join("\n") + "\n";
}
