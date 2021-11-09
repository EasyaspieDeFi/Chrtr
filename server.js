import express from 'express'
import fetch from 'cross-fetch'
import candlesRoute from "./routes/candles.js"
import pairsRoute from "./routes/pairs.js"
import tokenRoute from "./routes/tokens.js"

const app = express()

app.use("/api/v1/candles", candlesRoute)
app.use("/api/v1/market", pairsRoute)
app.use("/api/v1/token_info", tokenRoute)

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`listening on ${PORT}`))