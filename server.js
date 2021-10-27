import express from 'express'
import fetch from 'cross-fetch'
import moment from 'moment'
import BigNumber from 'bignumber.js'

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
                        isBuy = null
    
                    swapSide = swap.amount0In !== "0" && baseToken !== token0 || swap.amount0In === "0" && baseToken === token0 ? (swapSide = 0, isBuy =! 0 ) : (swapSide = 1, isSell =! 0)
                    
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
            let r = resp.data.swaps
            let result = r.map(swap => {
                const token1 = swap.pair.token1.id
                const token0 = swap.pair.token0.id    

                let baseToken = token0 === WAVAX_ADDRESS ? token1 :  token0

                let swapSide = 0,
                    isSell = null, 
                    isBuy = null,
                    reflective = null

                const REFLECTIVE_GB = "0x7ec396ecbe2186bc7d624527c776a66c55aa86d6"
        
                swapSide = swap.amount0In !== "0" && baseToken !== token0 || swap.amount0In === "0" && baseToken === token0 ? (swapSide = 0, isBuy =!0 ) : (swapSide = 1, isSell =!0)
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

app.get('/dev_chart/:token0/:token1', async (req, res, next) => {

    //check to see if marketPair is in Ethereum correct format
    if(!req.params.token0.toLowerCase() || !/0x[a-fA-F0-9]{40}/.test(req.params.token1.toLowerCase())) {
        try {
            throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
        } catch (err) {
            return res.status(400).json({ error: err.toString() })
        }
    }

    const token0 = req.params.token0.toLowerCase()
    const token1 = req.params.token1.toLowerCase()
    console.log(`Token 0: ${token0}`)
    console.log(`Token 1: ${token1}`)
    
    //86400
    // https://thegraph.com/legacy-explorer/subgraph/traderjoe-xyz/exchange
    console.log(Date.now())
    const joeQuery = (_token0, _token1, skip) => `{
        candles(first: 1000, skip: ${skip}, orderBy: time, orderDirection: asc, where: {
            token0: "${_token0}", token1: "${_token1}", period: 3600
        }) {
          time
          open
          low
          high
          close
          __typename
        }
      } `

    try {


        let resultFound = false
        //let skip = 0


        var getStuff = async () => {

            let skip = 0
        
            while(true) {
        
                console.log(skip)
                const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles'
                const response = await fetch(SG_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        query: joeQuery(token0, token1, skip)
                    })
                })

                //console.log(joeQuery(token0, token1, skip))

                const resp = await response.json()
                console.log(resp)

                if(resp.data.candles.length < 1000) {
                    console.log(`Counted candles ${resp.data.candles.length}`)
                    //res.json("Nope")
                    break
                }

                skip += 1000
                console.log("Do I reach here?")
        
                //const data = resp
                //console.log(data)
                //console.log(skip)
        
                //Do something with data
                let isTokenPerAvax = false
                if(token0 === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
                    isTokenPerAvax = false
                } else {
                    isTokenPerAvax = true
                }
        
                //console.log("Im called ehre")
        
                if(isTokenPerAvax) {
                    res.json(resp.data.candles.map(v => ({...v, 
                        time: v.time, 
                        open: (1 / parseFloat(v.open)),
                        close: (1 / parseFloat(v.close)),
                        high: (1 / parseFloat(v.high)),
                        low: (1 / parseFloat(v.low)),
                    }))) 
                } else {
                    res.json(resp.data.candles.map(v => ({...v, 
                        time: v.time
                    }))) 
                }
        
            };
        
            console.log("Look ma! I waited!"); //Wont't run till the while is done
        
        };

        //getStuff()

        const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles'
        const response = await fetch(SG_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: joeQuery(token0, token1, 0)
            })
        })

        const resp = await response.json()
        
        let isTokenPerAvax = false
        if(token0 === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
            isTokenPerAvax = false
        } else {
            isTokenPerAvax = true
        }

        console.log("Im called ehre")

        if(isTokenPerAvax) {
            res.json(resp.data.candles.map(v => ({...v, 
                time: v.time, 
                open: (1 / parseFloat(v.open)),
                close: (1 / parseFloat(v.close)),
                high: (1 / parseFloat(v.high)),
                low: (1 / parseFloat(v.low)),
            }))) 
        } else {
            res.json(resp.data.candles.map(v => ({...v, 
                time: v.time
            }))) 
        }

    } catch (error) {
        console.log(error)
    }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`listening on ${PORT}`))