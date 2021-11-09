import express from "express"
import { fetchCandles } from "../controllers/candles.js"
import { fetchExchange } from "../controllers/exchange.js"

const router = express.Router()

router.get("/", async (req, res) => {
  let token0 = req.query.token0 || "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7",
    token1 = req.query.token1 || "0xb54f16fb19478766a268f172c9480f8da1a7c9c3",
    duration = req.query.duration || 3600,
    first = req.query.first || 1000,
    skip = req.query.skip || 0

  let candles = await fetchCandles(token0, token1, duration, first, skip)
  let exchange = await fetchExchange()

  if (candles?.status === "error" || exchange?.status === "error") {
    //return res.status(500).json("An error occured")
    return
  }

  let conversionRate = exchange[0].priceUSD

  candles = candles.map((candle) => {
    let exchangeForCandleDay = exchange.find((e) => {
      let exchangeDate = new Date(e.date * 1000).toDateString()
      let candleDate = new Date(candle.time * 1000).toDateString()
      
      return exchangeDate === candleDate
    })

    if (exchangeForCandleDay && exchangeForCandleDay.priceUSD !== 0) {
        conversionRate = exchangeForCandleDay.priceUSD
    }
        
    // any usd pair should not be calculated with conversionRate
    //const usdCoins = ["0xc7198437980c041c805a1edcba50c1ce5db95118", "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664", "0xf64e1c5b6e17031f5504481ac8145f4c3eab4917", "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"]
    const usdCoins = ["0x130966628846bfd36ff31a822705796e8cb8c18d"]

    if(usdCoins.includes(token0) || usdCoins.includes(token1)) {
        return {
            ...candle,
            high: candle.high,
            low: candle.low,
            open: candle.open,
            close: candle.close,
        }
    }

    return {
        ...candle,
        // high: candle.high * conversionRate,
        // low: candle.low * conversionRate,
        // open: candle.open * conversionRate,
        // close: candle.close * conversionRate,
      }

  })

  res.status(200).json(candles)
})

export default router
