import "dotenv/config";
import express from "express";
import { createScreener } from "./core/screener";
import { toCsv } from "./core/csv";

const apiKey = process.env.ALCHEMY_API_KEY;
if (!apiKey) {
  console.error("Missing ALCHEMY_API_KEY. Copy .env.example to .env and add your key.");
  process.exit(1);
}

const screener = createScreener(apiKey);
const app = express();
const port = Number(process.env.PORT) || 8787;

// Screen one address (Ethereum or Solana, auto-detected). ?format=csv streams a
// download; otherwise returns JSON. The Alchemy key lives only here, never in
// the browser.
app.get("/api/screen", async (req, res) => {
  const input = String(req.query.address ?? "");

  let result;
  try {
    result = await screener.screen(input);
  } catch (err) {
    // Validation errors are the client's fault (400); anything else is upstream.
    const message = (err as Error).message;
    if (message.includes("not a valid")) {
      return res.status(400).json({ error: message });
    }
    console.error(err);
    return res.status(502).json({ error: "Failed to fetch on-chain data" });
  }

  if (req.query.format === "csv") {
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${result.address}.csv"`);
    return res.send(toCsv([result]));
  }
  return res.json(result);
});

app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
