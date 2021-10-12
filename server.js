import express from 'express'
import fetch from 'cross-fetch'

const app = express()

app.get('/api/:marketPair/:maxTrades', async (req, res, next) => {

    // check to see if marketPair is in Ethereum correct format
    if(!req.params.marketPair.toLowerCase() || !/0x[a-fA-F0-9]{40}/.test(req.params.marketPair.toLowerCase())) {
        try {
            throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
        } catch (err) {
            return res.status(400).json({ error: err.toString() })
        }
    }

    const address = req.params.marketPair.toLowerCase()
    const displayTrades = req.params.maxTrades
    //console.log(`Call made: contract address: ${address} - ${new Date()}`)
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
                logIndex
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

    try {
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
    } catch (error) {
        console.log(error)
    }
})

app.get('/chart/:marketPair/:maxTrades', async (req, res, next) => {

    // check to see if marketPair is in Ethereum correct format
    // if(!req.params.marketPair.toLowerCase() || !/0x[a-fA-F0-9]{40}/.test(req.params.marketPair.toLowerCase())) {
    //     try {
    //         throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
    //     } catch (err) {
    //         return res.status(400).json({ error: err.toString() })
    //     }
    // }

    const address = req.params.marketPair.toLowerCase()
    const displayTrades = req.params.maxTrades
    //console.log(`Call made: contract address: ${address} - ${new Date()}`)
    // https://thegraph.com/legacy-explorer/subgraph/traderjoe-xyz/exchange
    const joeQuery = (address) => `{
        candles(where: {token0: "0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd", 
          token1: "0xc7198437980c041c805a1edcba50c1ce5db95118", 
          period: 14400}, 
          orderBy: time, 
          orderDirection: desc, 
          first: 400) {
          close
        }
      }
      `

    try {
        const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles'
        const response = await fetch(SG_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: joeQuery(address)
            })
        })

        const resp = await response.json()
        res.json(resp)

    } catch (error) {
        console.log(error)
    }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`listening on ${PORT}`))