import express from 'express'
import candlesRoute from "./routes/chartingCandles.js"
import pairsRoute from "./routes/marketPairs.js"
import tokenRoute from "./routes/tokenDayData.js"
import statsRoute from "./routes/tokenStatistics.js"
import topPairsRoute from "./routes/topTokenPairs.js"
import blacklist from './blacklist.js' // blocked in CF 

const app = express()
app.use((req, res, next) => {

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress     
    if(blacklist.includes(ip)) {
        return res.json({
            "error": "Thats not cool!"
        })
    } 
    
    const allowedOrigins = ['https://chrtr.io', 'https://serve.chrtr.io', 'http://localhost:3000']
    const origin = req.headers.origin
    if (allowedOrigins.includes(origin)) {
         res.setHeader('Access-Control-Allow-Origin', origin)
    }

    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept")
    return next()
})

app.get('/api/v1', function(req, res) {
    res.json({
        result: "ok"
    })
})

app.use("/api/v1/candles", candlesRoute)
app.use("/api/v1/market", pairsRoute)
app.use("/api/v1/token_info", tokenRoute)
app.use("/api/v1/toppairs", topPairsRoute)
app.use("/api/v1/stats", statsRoute)


// 3001 = server
const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`listening on ${PORT}`))