import express from "express";
import fetch from "cross-fetch";

const router = express.Router();

const UA = "chrtr-backend/1.0 (+https://chrtr.io)";

function toSwapShape(trades, baseTokenAddrLower) {
  // Convert Dexscreener "trades" to the minimal structure your UI expects
  return trades.map(t => {
    const isBuy = t.side?.toLowerCase() === "buy";
    const isSell = !isBuy;
    // Heuristic: if base token is token0, a "buy" means amount0In>0 (old model). We just carry side.
    return {
      id: t.txId || `${t.txId}-${t.blockNumber || ""}`,
      amountUSD: t.priceUsd ? String(t.priceUsd) : "0",
      timestamp: Math.floor((t.timestamp || Date.now()) / 1000),
      amount0In: isBuy ? "1" : "0",
      amount1In: isBuy ? "0" : "1",
      amount0Out: isBuy ? "0" : "1",
      amount1Out: isBuy ? "1" : "0",
      to: t.to || "",
      sender: t.from || "",
      logIndex: 0,
      pair: {
        id: t.pairAddress || "",
        name: t.pair?.name || `${t.baseToken?.symbol || ""}/${t.quoteToken?.symbol || ""}`.trim(),
        token0Price: t.priceNative || t.priceUsd || "0",
        token1Price: t.priceUsd || "0",
        token0: {
          symbol: t.baseToken?.symbol || "",
          id: (t.baseToken?.address || "").toLowerCase(),
          decimals: t.baseToken?.decimals ?? 18,
          name: t.baseToken?.name || t.baseToken?.symbol || ""
        },
        token1: {
          symbol: t.quoteToken?.symbol || "",
          id: (t.quoteToken?.address || "").toLowerCase(),
          decimals: t.quoteToken?.decimals ?? 18,
          name: t.quoteToken?.name || t.quoteToken?.symbol || ""
        }
      },
      transaction: {
        id: t.txId || "",
        timestamp: Math.floor((t.timestamp || Date.now()) / 1000),
        swaps: []
      },
      swapSide: isBuy ? "buy" : "sell",
      isSell,
      isBuy,
      reflective: false
    };
  });
}

router.get("/", async (req, res) => {
  try {
    const chain = (req.query.chain || "ethereum").toLowerCase();
    const pairRaw = req.query.pair || "0x454e67025631c065d3cfad6d71e6892f74487a15";
    const limit = Math.max(1, Math.min(parseInt(req.query.limit || "25", 10), 200));
    const pair = pairRaw.toLowerCase();

    if (!/^0x[a-f0-9]{40}$/.test(pair)) {
      return res.status(400).json({ error: "Invalid pair address" });
    }

    console.log(`Request PAIR: ${pair} on ${chain} - LIMIT: ${limit}`);

    // ---- Try PATH form first: /trades/{chain}/{pair}
    const urlPath = `https://api.dexscreener.com/latest/dex/trades/${chain}/${pair}?limit=${limit}`;

    // ---- Then try QUERY form: /trades?pairId=chain:pair
    const urlQuery = `https://api.dexscreener.com/latest/dex/trades?pairId=${chain}:${pair}&limit=${limit}`;

    let trades = [];

    // small helper to fetch JSON safely
    const getJSON = async (url) => {
      const r = await fetch(url, {
        headers: {
          "User-Agent": UA,
          "Accept": "application/json"
        },
        timeout: 10_000
      });
      const ct = r.headers.get("content-type") || "";
      if (!r.ok || !ct.includes("application/json")) {
        const text = await r.text().catch(() => "");
        console.warn(`Dexscreener non-JSON or not OK at ${url}: ${r.status} ${ct} body: ${text.slice(0,200)}`);
        return null;
      }
      return await r.json();
    };

    // 1) PATH
    const j1 = await getJSON(urlPath);
    if (j1 && Array.isArray(j1.trades) && j1.trades.length) {
      trades = j1.trades;
    } else {
      // 2) QUERY
      const j2 = await getJSON(urlQuery);
      if (j2 && Array.isArray(j2.trades) && j2.trades.length) {
        trades = j2.trades;
      }
    }

    // Optional: if still empty, at least confirm the pair exists:
    if (!trades.length) {
      const pairsUrl = `https://api.dexscreener.com/latest/dex/pairs/${chain}/${pair}`;
      const pairs = await getJSON(pairsUrl);
      console.log(`Pairs lookup for ${chain}:${pair} ->`,
        pairs?.pairs?.length ? `found ${pairs.pairs.length}` : "none");
    }

    const swaps = toSwapShape(trades, trades?.[0]?.baseToken?.address?.toLowerCase());
    return res.json({ data: { swaps } });

  } catch (err) {
    console.error("marketPairs error:", err.message || err);
    return res.json({ data: { swaps: [] } });
  }
});

export default router;
