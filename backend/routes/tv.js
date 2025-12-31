import { Router } from "express";
import fetch from "cross-fetch";

const router = Router();

// Add CORS headers to all TV routes
router.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// UniswapV2 ETH/USDC pair as default when using Dexscreener
const DEFAULT_ETH_USDC_PAIR = "0xb4e16d0168e52d35cacd2c6185b44281ec28c9dc";

// Simple cache for CoinGecko data to avoid rate limiting
const ohlcCache = {
  data: null,
  timestamp: 0,
  ttl: 300000, // 5 minute cache to avoid rate limiting
};

async function getCachedOHLC(days) {
  const now = Date.now();
  
  // Return cached data if still valid
  if (ohlcCache.data && (now - ohlcCache.timestamp) < ohlcCache.ttl) {
    console.log('[history] Using cached CoinGecko data');
    return ohlcCache.data;
  }
  
  const cgUrl = `https://api.coingecko.com/api/v3/coins/ethereum/ohlc?vs_currency=usd&days=${Math.min(days, 90)}`;
  console.log(`[history] Fetching from CoinGecko: ${cgUrl}`);
  
  try {
    const cgRes = await fetch(cgUrl, {
      headers: { 
        "User-Agent": "chrtr-backend/1.0", 
        "Accept": "application/json" 
      },
    });
    
    if (cgRes.ok) {
      const cgJson = await cgRes.json();
      if (Array.isArray(cgJson) && cgJson.length > 0) {
        // Cache the successful response
        ohlcCache.data = cgJson;
        ohlcCache.timestamp = now;
        console.log(`[history] CoinGecko returned ${cgJson.length} candles (cached)`);
        return cgJson;
      }
    } else {
      console.error(`[history] CoinGecko error: ${cgRes.status}`);
      // Return cached data even if stale when API fails
      if (ohlcCache.data) {
        console.log('[history] Using stale cache due to API error');
        return ohlcCache.data;
      }
    }
  } catch (err) {
    console.error('[history] CoinGecko fetch error:', err.message);
    // Return cached data even if stale when API fails
    if (ohlcCache.data) {
      console.log('[history] Using stale cache due to fetch error');
      return ohlcCache.data;
    }
  }
  
  return null;
}

router.get("/config", (req, res) => {
  // Add cache control headers to prevent stale config
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  
  res.json({
    supported_resolutions: ["1","5","15","60","240","1D"],
    supports_group_request: false,
    supports_search: true,
    supports_marks: false,
    supports_timescale_marks: false,
    supports_time: true,
  });
});

router.get("/time", (req, res) => {
  res.send(String(Math.floor(Date.now() / 1000)));
});

router.get("/symbols", (req, res) => {
  const { symbol = "ETHUSD:coingecko" } = req.query;
  res.json({
    name: symbol, ticker: symbol, description: symbol,
    type: "crypto", session: "24x7",
    exchange: "chrtr", listed_exchange: "chrtr",
    timezone: "Etc/UTC", minmov: 1, pricescale: 100,
    has_intraday: true, supported_resolutions: ["1","5","15","60","240","1D"],
    volume_precision: 2, data_status: "streaming",
  });
});

router.get("/search", (req, res) => {
  const { query = "", limit = 50 } = req.query;
  // Return empty array if no query, otherwise return a valid search result
  if (!query || query.trim() === "") {
    return res.json([]);
  }
  res.json([{ 
    symbol: query, 
    full_name: query, 
    description: query, 
    ticker: query, 
    type: "crypto", 
    exchange: "chrtr",
    listed_exchange: "chrtr"
  }]);
});

// TradingView history endpoint - uses CoinGecko for ETH price data with caching
router.get("/history", async (req, res) => {
  const {
    symbol = "ETHUSDC",
    resolution = "60",
    from = 0,
    to = Math.floor(Date.now() / 1000),
  } = req.query;

  console.log(`[history] symbol=${symbol}, resolution=${resolution}, from=${from}, to=${to}`);

  // Calculate number of days to request based on range
  const fromTs = parseInt(from, 10);
  const toTs = parseInt(to, 10);
  const days = Math.max(1, Math.ceil((toTs - fromTs) / 86400));
  
  try {
    // Use cached CoinGecko data to avoid rate limiting
    const cgJson = await getCachedOHLC(days);
    
    if (cgJson && cgJson.length > 0) {
      // CoinGecko returns [timestamp, open, high, low, close]
      const result = { s: "ok", t: [], o: [], h: [], l: [], c: [], v: [] };
      
      cgJson.forEach(([timestamp, open, high, low, close]) => {
        const t = Math.floor(timestamp / 1000); // Convert ms to seconds
        result.t.push(t);
        result.o.push(Number(open));
        result.h.push(Number(high));
        result.l.push(Number(low));
        result.c.push(Number(close));
        result.v.push(0); // CoinGecko OHLC doesn't include volume
      });
      
      console.log(`[history] Returning ${result.t.length} candles`);
      return res.json(result);
    }

    console.log(`[history] No data available`);
    return res.json({ s: "no_data", nextTime: toTs });
  } catch (err) {
    console.error("/history error:", err);
    return res.json({ s: "error", errmsg: err.message });
  }
});

export default router;
