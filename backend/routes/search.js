import express from "express";
import fetch from "cross-fetch";

const router = express.Router();

const CHAIN_MAP = {
  ethereum: "ethereum",
  hyperevm: "hyperevm",
};

router.get("/", async (req, res) => {
  const query = String(req.query.q || req.query.query || "").trim();
  const chainRaw = String(req.query.chain || "ethereum").toLowerCase();
  const chain = CHAIN_MAP[chainRaw] || chainRaw;

  if (!query) {
    return res.json({ data: [] });
  }

  const url = `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(query)}`;

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "chrtr-backend/1.0",
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      return res.status(502).json({ error: "Search provider error" });
    }

    const json = await response.json();
    const pairs = Array.isArray(json?.pairs) ? json.pairs : [];

    const filtered = chain
      ? pairs.filter((pair) => String(pair.chainId || "").toLowerCase() === chain)
      : pairs;

    const results = filtered
      .filter((pair) => pair?.pairAddress)
      .map((pair) => ({
        name: `${pair?.baseToken?.symbol || "?"}/${pair?.quoteToken?.symbol || "?"}`,
        address: pair.pairAddress,
        exchange: pair.dexId || "dexscreener",
        chain: pair.chainId || chain,
        icons: [
          pair?.baseToken?.logoURI ||
            pair?.baseToken?.logoUrl ||
            pair?.info?.imageUrl ||
            "",
        ],
      }));

    return res.json({ data: results });
  } catch (err) {
    console.error("search error:", err.message || err);
    return res.json({ data: [] });
  }
});

export default router;
