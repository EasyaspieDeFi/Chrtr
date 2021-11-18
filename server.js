import express from 'express'
import fetch from 'cross-fetch'
import candlesRoute from "./routes/candles.js"
import pairsRoute from "./routes/pairs.js"
import tokenRoute from "./routes/tokens.js"
import topPairsRoute from "./routes/toppairs.js"
import path from 'path'

const app = express()

app.use(function (req, res, next) {
    res.header("Access-Control-Allow-Origin", "https://focus-surfer-332514.uc.r.appspot.com")
    res.header("Access-Control-Allow-Origin", "https://chrtr.io")
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept")
    next()
})

app.get('/', function(req, res) {
    res.json("Nothing to see here")
})

app.use("/api/v1/candles", candlesRoute)
app.use("/api/v1/market", pairsRoute)
app.use("/api/v1/token_info", tokenRoute)
app.use("/api/v1/toppairs", topPairsRoute)

const PORT = process.env.PORT || 8080
app.listen(PORT, () => console.log(`listening on ${PORT}`))