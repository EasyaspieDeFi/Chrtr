import express from 'express'
import fetch from 'cross-fetch'

const app = express()

// debug
const swapList = [
    "0x7ec396ecbe2186bc7d624527c776a66c55aa86d6", // GB
    "0x454e67025631c065d3cfad6d71e6892f74487a15", // JOEWAVAX
    "0x67926d973cd8ee876ad210faaf7dffa99e414acf", // JOE-USDC.e
    "0x1643de2efb8e35374d796297a9f95f64c082a8ce", // JOE-USDT.e
    "0xf64e1c5b6e17031f5504481ac8145f4c3eab4917" // WAVAXTIME
]

app.get('/api/:marketPair/:maxTrades', async (req, res, next) => {

    // check to see if marketPair is in Ethereum correct format
    if(!req.params.marketPair || !/0x[a-fA-F0-9]{40}/.test(req.params.marketPair)) {
        try {
            throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
        } catch (err) {
            return res.status(400).json({ error: err.toString() })
        }
    }

    const address = req.params.marketPair
    const displayTrades = req.params.maxTrades
    // https://thegraph.com/legacy-explorer/subgraph/traderjoe-xyz/exchange
    const joeQuery = (address) => `{
        swaps(first: ${displayTrades}, orderBy: timestamp, orderDirection: desc,
            where: {
                pair: "${address}"
            }) {
                amountUSD
                timestamp
                amount0In
                amount1In
                amount0Out
                amount1Out
                to
                sender
                pair {
                    id
                    name
                    token0Price
                    token1Price
                    token0 {
                        symbol
                        id
                        decimals
                        name
                    }
        
                    token1 {
                        symbol
                        id
                        decimals
                        name
                    }
                }
            transaction {
                id
                timestamp
            }
        }
    }`

    const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange'
    const response = await fetch(SG_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            query: joeQuery(address)
        })
    })

    const resp = await response.json()
    res.json(resp)
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`listening on ${PORT}`))