import express from "express"
import fetch from 'cross-fetch'
import config from '../config.js'

const router = express.Router()

router.get("/", async (req, res) => {

    let pair = req.query.pair || "0x454e67025631c065d3cfad6d71e6892f74487a15",
    limit = req.query.limit || "25"

    // check to see if marketPair is in Ethereum correct format
    if(!pair.toLowerCase() || !/0x[a-fA-F0-9]{40}/.test(pair.toLowerCase())) {
        try {
            throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
        } catch (err) {
            return res.status(400).json({ error: err.toString() })
        }
    }

    console.log(`Request PAIR: ${pair.toLowerCase()} - LIMT: ${limit}`)
    
    const address = pair.toLowerCase()
    let displayTrades = limit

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

                    pair {
                        token0 {
                            id
                            symbol
                        }
                        token1 {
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
        const response = await fetch(config.exchange_sg, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: joeQuery(address)
            })
        })

            const resp = await response.json()

            // wavax can't be the base pair of the token if so reverse token0 and token1
            const WAVAX_ADDRESS = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7" 
            let r = resp.data.swaps
            let result = r.map(swap => {
                const token1 = swap.pair.token1.id
                const token0 = swap.pair.token0.id    

                let baseToken = token0 === (WAVAX_ADDRESS) ? token1 :  token0

                let swapSide = 0,
                    isSell = null, 
                    isBuy = null,
                    reflective = null

                /*
                    * Issue with reflective tokens are basically because 
                    * that all fields amount0In, amount0Out, ... are filled with data so I don't know how to determine whether its a buy or sell 
                    * so mainly checking for now until I find a solution ..  
                */
                const REFLECTIVE_GB = "0x7ec396ecbe2186bc7d624527c776a66c55aa86d6"
                const REVERSE_COINS = [
                    "0xf6c94d6992f692ef857ecdb3288a76c6d5c16e64", 
                    "0x3e5f198b46f3de52761b02d4ac8ef4ceceac22d6", 
                    "0xa3f1f5076499ec37d5bb095551f85ab5a344bb58", 
                    "0x3d3c8f98210a01ec9daa779b21651c2aa57f8ab1", 
                    "0x425c45adfb53861e5db8f17d9b072ab60d4404d8", 
                    "0x113f413371fc4cc4c9d6416cf1de9dfd7bf747df"
                ]
        
                swapSide = swap.amount0In !== "0" && baseToken !== token0 || swap.amount0In === "0" && baseToken === token0 ? (swapSide = 0, isBuy =!0 ) : (swapSide = 1, isSell =!0)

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
        

    } catch (error) {
        console.log(error)
    }
})

export default router