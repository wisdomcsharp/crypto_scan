import "dotenv/config";
import { writeFileSync } from "node:fs";
import { createScreener } from "./core/screener";
import { toCsv } from "./core/csv";
import type { ScreenResult } from "./core/types";

const USAGE =
  "Usage: npm run cli -- <address> [<address> ...] [--out result.csv]";

async function main() {
  const apiKey = process.env.ALCHEMY_API_KEY;
  if (!apiKey) {
    console.error("Missing ALCHEMY_API_KEY. Copy .env.example to .env and add your key.");
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const outFile = outIndex !== -1 ? args[outIndex + 1] : undefined;

  // Everything that isn't a flag or the --out value is treated as an address.
  const skip = new Set<number>();
  if (outIndex !== -1) skip.add(outIndex).add(outIndex + 1);
  const addresses = args.filter((a, i) => !skip.has(i) && !a.startsWith("--"));

  if (addresses.length === 0) {
    console.error(USAGE);
    process.exit(1);
  }

  const screener = createScreener(apiKey);
  const results: ScreenResult[] = [];
  for (const address of addresses) {
    process.stderr.write(`Screening ${address}…\n`);
    let result: ScreenResult;
    try {
      result = await screener.screen(address);
    } catch (err) {
      console.error((err as Error).message);
      process.exit(1);
    }
    if (result.capped) {
      process.stderr.write(
        "  note: high activity — total_transfers is a lower bound.\n",
      );
    }
    results.push(result);
  }

  const csv = toCsv(results);
  if (outFile) {
    writeFileSync(outFile, csv);
    process.stderr.write(`Wrote ${results.length} row(s) to ${outFile}\n`);
  } else {
    process.stdout.write(csv);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
