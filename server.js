import express from 'express'
import fetch from 'cross-fetch'
import candlesRoute from "./routes/candles.js";

const app = express()


app.use("/api/v1/candles", candlesRoute)


app.get('/api/:marketPair/:maxTrades', async (req, res, next) => {

    // check to see if marketPair is in Ethereum correct format
    if(!req.params.marketPair.toLowerCase() || !/0x[a-fA-F0-9]{40}/.test(req.params.marketPair.toLowerCase())) {
        try {
            throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
        } catch (err) {
            return res.status(400).json({ error: err.toString() })
        }
    }

    console.log(`[${new Date()}] Request made to ${req.params.marketPair.toLowerCase()} - ${req.params.maxTrades}`)

    const address = req.params.marketPair.toLowerCase()
    let displayTrades = req.params.maxTrades

    // https://thegraph.com/legacy-explorer/subgraph/traderjoe-xyz/exchange
    const joeQuery = (address) => `{
        swaps(first: ${displayTrades}, orderBy: timestamp, orderDirection: desc,
            where: {
                pair: "${address}"
            }) {
                __typename
                id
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
                swaps {
                    sender

                    pair{
                        token0{
                            id
                            symbol
                        }
                        token1{
                            id
                            symbol
                        }
                        token0Price
                        token1Price
                    }
                    to
                }   
            }
        }
    }`

    const pngQuery = (address) => `{
        swaps(first: ${displayTrades}, orderBy: timestamp, orderDirection: desc,
            where: {
                pair: "${address}"
            }) {
                id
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
                swaps {
                    pair{
                        token0{
                            id
                            symbol
                        }
                        token1{
                            id
                            symbol
                        }
                        token0Price
                        token1Price
                    }
                    to
                }   
            }
        }
    }`

    try {
        //https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange
        //https://api.thegraph.com/subgraphs/name/token-terminal/trader-joe-v1-avalanche
        let SG_URL = "https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange"
        const response = await fetch(SG_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: joeQuery(address)
            })
        })

        const resp = await response.json()
        
        // If it's empty lets try to find the coin on Pangolin?
        if(resp.data.swaps.length === 0) {
            try {
                const SG_URL = 'https://api.thegraph.com/subgraphs/name/dasconnor/pangolin-dex'
                const response = await fetch(SG_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        query: pngQuery(address)
                    })
                })
        
                const resp = await response.json()
                const WAVAX_ADDRESS = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7" // wavax can't be the base pair 
                let r = resp.data.swaps
                let result = r.map(swap => {
                    const token1 = swap.pair.token1.id
                    const token0 = swap.pair.token0.id    

                    let baseToken = token0 === WAVAX_ADDRESS ? token1 :  token0
                    let swapSide = 0,
                        isSell = null, 
                        isBuy = null,
                        reflective = null
    
                    swapSide = swap.amount0In !== "0" && baseToken !== token0 || swap.amount0In === "0" && baseToken === token0 ? (swapSide = 0, isBuy =!0 ) : (swapSide = 1, isSell =!0)

                    // const REVERSE_COINS = ["0xbd918ed441767fe7924e99f6a0e0b568ac1970d9"]

                    // if(REVERSE_COINS.includes(address)) {
                    //     reflective = false
                    //     isSell = !isSell
                    //     isBuy = !isBuy
                    // }
      

                    const identifySide = isBuy ? "buy" : "sell"
    
                    return ({
                        ...swap,
                        swapSide: identifySide,
                        isSell: isSell ? true : false,
                        isBuy: isBuy ? true : false
                    })
                })
    
                res.json({
                    "data": {
                        "swaps": result,
                        exchange: "pangolin"
                    }
                })

            } catch (error) {
                console.log(error)
            }
        } else {
           
            const WAVAX_ADDRESS = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7" // wavax can't be the base pair 
            const USD_ADDRESS = "0x3d3c8f98210a01ec9daa779b21651c2aa57f8ab1"
            let r = resp.data.swaps
            let result = r.map(swap => {
                const token1 = swap.pair.token1.id
                const token0 = swap.pair.token0.id    

                let baseToken = token0 === (WAVAX_ADDRESS) ? token1 :  token0

                let swapSide = 0,
                    isSell = null, 
                    isBuy = null,
                    reflective = null

                const REFLECTIVE_GB = "0x7ec396ecbe2186bc7d624527c776a66c55aa86d6"
                const REFLECTIVE_TRACTOR = "0x601e0f63be88a52b79dbac667d6b4a167ce39113"

                const REVERSE_COINS = ["0x3d3c8f98210a01ec9daa779b21651c2aa57f8ab1", "0x425c45adfb53861e5db8f17d9b072ab60d4404d8"]
        
                swapSide = swap.amount0In !== "0" && baseToken !== token0 || swap.amount0In === "0" && baseToken === token0 ? (swapSide = 0, isBuy =!0 ) : (swapSide = 1, isSell =!0)

                // corrupted doesnt work 100% wtf man
                if(address === REFLECTIVE_TRACTOR) {
                    if(swap.amount0In > 0 && swap.amount1Out < swap.amount0Out) {
                        reflective = true
                        isSell = !isSell
                        isBuy = !isBuy
                    } 
                }

                if(REVERSE_COINS.includes(address)) {
                    reflective = false
                    isSell = !isSell
                    isBuy = !isBuy
                }

                if(address === REFLECTIVE_GB) {
                    if(swap.amount0In > 0 && swap.amount0In < swap.amount0Out) {
                        reflective = true
                        isSell = !isSell
                        isBuy = !isBuy
                    }
                }
                const identifySide = isBuy ? "buy" : "sell"

                return ({
                    ...swap,
                    swapSide: identifySide,
                    isSell: isSell ? true : false,
                    isBuy: isBuy ? true : false,
                    reflective: reflective
                })
            })

            res.json({
                "data": {
                    "swaps": result
                }
            })
        }

    } catch (error) {
        console.log(error)
    }
})

app.get('/token_info/:token0/', async (req, res, next) => {

    if(!req.params.token0.toLowerCase()) {
        try {
            throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
        } catch (err) {
            return res.status(400).json({ error: err.toString() })
        }
    }

    const token0 = req.params.token0.toLowerCase()
    const joeQuery = () => `{
        token(id: "${token0}") {
          id
          symbol
          name
          
          dayData(orderBy:date, orderDirection: desc, first: 2) {
            priceUSD
            volumeUSD
            date
          }
        }
      }`

      const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange'
      const response = await fetch(SG_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              query: joeQuery(token0)
          })
      })

    const resp = await response.json()
    res.json(resp)
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`listening on ${PORT}`))