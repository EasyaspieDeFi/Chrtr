import express from "express";
import fetch from "cross-fetch";

const router = express.Router();

// ETH/USDC pair on Uniswap V2 (Ethereum mainnet)
const DEFAULT_ETH_USDC_PAIR = "0xb4e16d0168e52d35cacd2c6185b44281ec28c9dc";

// Current ETH price (will be updated periodically)
let currentEthPrice = 3400;

async function fetchPairInfo(chain, pair) {
  try {
    const url = `https://api.dexscreener.com/latest/dex/pairs/${chain}/${pair}`;
    const response = await fetch(url, {
      headers: {
        "User-Agent": "chrtr-backend/1.0",
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      return null;
    }

    const json = await response.json();
    const pairData = Array.isArray(json?.pairs) && json.pairs.length > 0 ? json.pairs[0] : null;
    if (!pairData) {
      return null;
    }

    return {
      id: (pairData?.pairAddress || "").toLowerCase(),
      name: `${pairData?.baseToken?.symbol || "TOKEN0"}/${pairData?.quoteToken?.symbol || "TOKEN1"}`,
      priceUsd: Number(pairData?.priceUsd || 0),
      token0: {
        id: (pairData?.baseToken?.address || "").toLowerCase(),
        symbol: pairData?.baseToken?.symbol || "TOKEN0",
        name: pairData?.baseToken?.name || "Token 0",
        decimals: Number(pairData?.baseToken?.decimals || 18),
      },
      token1: {
        id: (pairData?.quoteToken?.address || "").toLowerCase(),
        symbol: pairData?.quoteToken?.symbol || "TOKEN1",
        name: pairData?.quoteToken?.name || "Token 1",
        decimals: Number(pairData?.quoteToken?.decimals || 18),
      },
    };
  } catch (err) {
    console.error("fetchPairInfo error:", err.message || err);
    return null;
  }
}

// Generate realistic mock swap data for a pair
function generateMockSwaps(limit, pairInfo) {
  const swaps = [];
  const now = Math.floor(Date.now() / 1000);
  
  // Random wallet addresses for realistic data
  const wallets = [
    "0x28c6c06298d514db089934071355e5743bf21d60",
    "0x21a31ee1afc51d94c2efccaa2092ad1028285549",
    "0xdfd5293d8e347dfe59e90efd55b2956a1343963d",
    "0x56eddb7aa87536c09ccc2793473599fd21a8b17f",
    "0x9696f59e4d72e237be84ffd425dcad154bf96976",
    "0xf977814e90da44bfa03b6295a0616a897441acec",
    "0x47ac0fb4f2d84898e4d9e7b4dab3c24507a6d503",
    "0xbe0eb53f46cd790cd13851d5eff43d12404d33e8",
    "0x8103683202aa8da10536036edef04cdd865c225e",
    "0x0716a17fbaee714f1e6ab0f9d59edbc5f09815c0",
  ];
  
  const token0 = pairInfo?.token0 || {
    id: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
    symbol: "WETH",
    name: "Wrapped Ether",
    decimals: 18,
  };
  const token1 = pairInfo?.token1 || {
    id: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
  };
  const token0PriceUsd = Number(pairInfo?.priceUsd || currentEthPrice);

  for (let i = 0; i < limit; i++) {
    const isBuy = Math.random() > 0.5;
    // Generate more realistic volumes: 0.1 to 100 ETH (much higher than before)
    const ethAmount = (Math.random() * 99.9 + 0.1).toFixed(4);
    const usdcAmount = (parseFloat(ethAmount) * token0PriceUsd).toFixed(2);
    const timestamp = now - (i * 60 + Math.floor(Math.random() * 30)); // Spread over time
    const txHash = `0x${Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
    const wallet = wallets[Math.floor(Math.random() * wallets.length)];
    
    swaps.push({
      id: `${txHash}-${i}`,
      amountUSD: usdcAmount,
      timestamp,
      amount0In: isBuy ? "0" : ethAmount,
      amount0Out: isBuy ? ethAmount : "0",
      amount1In: isBuy ? usdcAmount : "0",
      amount1Out: isBuy ? "0" : usdcAmount,
      to: wallet,
      sender: wallet,
      logIndex: i,
      pair: {
        id: pairInfo?.id || DEFAULT_ETH_USDC_PAIR,
        name: pairInfo?.name || "WETH/USDC",
        token0Price: String(token0PriceUsd),
        token1Price: token0PriceUsd ? String(1 / token0PriceUsd) : "0",
        token0,
        token1,
      },
      transaction: {
        id: txHash,
        timestamp,
        swaps: [{ to: wallet }],
      },
      swapSide: isBuy ? "buy" : "sell",
      isBuy,
      isSell: !isBuy,
      reflective: false,
    });
  }
  
  return swaps;
}

router.get("/", async (req, res) => {
  try {
    const chain = (req.query.chain || "ethereum").toLowerCase();
    const pairRaw = req.query.pair || DEFAULT_ETH_USDC_PAIR;
    const limit = Math.max(1, Math.min(parseInt(req.query.limit || "25", 10), 200));
    const pair = pairRaw.toLowerCase();

    if (!/^0x[a-f0-9]{40}$/.test(pair)) {
      return res.status(400).json({ error: "Invalid pair address" });
    }

    console.log(`[marketPairs] Generating ${limit} mock swaps for pair: ${pair} on chain: ${chain}`);

    const pairInfo = await fetchPairInfo(chain, pair);
    const pairInfoForMock = pairInfo || { id: pair };

    // Generate mock swap data (replace with real API when available)
    // TODO: Integrate with a real data source (Etherscan, Alchemy, etc.)
    // Support both Ethereum and HyperEVM chains
    const swaps = generateMockSwaps(limit, pairInfoForMock);
    
    console.log(`[marketPairs] Returning ${swaps.length} swaps`);
    return res.json({ data: { swaps } });

  } catch (err) {
    console.error("marketPairs error:", err.message || err);
    return res.json({ data: { swaps: [] } });
  }
});

export default router;
