import React, { useState, useEffect } from "react"
import moment from 'moment'

export const PriceFetcher = () => {

    const [items, setData] = useState()

    useEffect(() => {
          // init run?
          loadValues() 
        
        // interval
        const interval = setInterval(() => {
            loadValues() 
            console.log('Run again!')
          }, 60 * 1000)
          return () => clearInterval(interval)
    }, [])
            
    const pngQuery = (address) => `{
        swaps(first: 100, orderBy: timestamp, orderDirection: desc,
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
           
                pair {
                    id
                    name
                    token1Price
                  }
            transaction {
                id
                timestamp
            }
        }
    }`

    async function loadValues() {
        const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange'
        const response = await fetch(SG_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: pngQuery("0x454e67025631c065d3cfad6d71e6892f74487a15")
            })
        })

        const resp = await response.json()
        if (response.ok) {
            setData(resp.data || "")
        }
    }


    // temp hardcode to backtest, will add dynamic filter
    const USDVOLUME = 0 

    // More backtesting required.
    // Need to find another way to define what a buy/sell is, not sure if accurate but by the looks of it = 
    // If value is greater than 0 in "amount0In" its a sell swap || "amount0Out" is the counter pair
    // if value is greater than 0 in "amount0Out" its a buy swap || "amount1Out" is the counter pair

    const TotalBuys = () => {
        const total = items && items.swaps.filter(f => f.amountUSD > USDVOLUME).map(x => Number(x.amount0Out) > 0 && x.amountUSD).reduce((x, y) => x + Number(y), 0)
        return <p>Total buys: ${Number(total).toFixed(2)}</p>;
    }

    const TotalSells = () => {
        const total = items && items.swaps.filter(f => f.amountUSD > USDVOLUME).map(x => Number(x.amount0In) > 0 && x.amountUSD).reduce((x, y) => x + Number(y), 0)
        return <p>Total sells: ${Number(total).toFixed(2)}</p>;
    }

    const DataParser = () => (
        <>
            <h4>Last 100 trades:</h4>
            <TotalBuys />
            <TotalSells />
            <table>
            <thead>
                <tr>
                    <th>Type</th>
                    <th>TOTAL USD</th>
                    <th>PRICE (AVAX)</th>
                    <th>AMOUNT (JOE)</th>
                    <th>TOTAL AVAX</th>
                    <th>FROM</th>
                    <th>TIME</th>
                    <th>TX</th>
                </tr>
            </thead>

            <tbody>
                {items && items.swaps.filter(f => f.amountUSD > USDVOLUME).map((item, k) => ( //
                    <tr style={Number(item.amount0In) > 0 ? {background: '#f4c4c5'} : { background: '#9ee4c6' } }>
                    <td>{Number(item.amount0In) > 0 ? 'SELL' : 'BUY' }</td>
                    <td>${Number(item.amountUSD).toFixed(2)}</td>
                    <td>{Number(item.pair.token1Price).toFixed(8)}</td>
                        <td>{
                            // sell
                            (Number(item.amount0In) > 0) ? Number(item.amount0In).toFixed(2) : Number(item.amount0Out).toFixed(2)
                        }</td>

                        <td>{
                            // buy
                            (Number(item.amount0Out) > 0) ?Number(item.amount1In).toFixed(8) : Number(item.amount1Out).toFixed(8) 
                        }</td>

                    <td>{item.to}</td>
                    <td>{ moment.unix(item.timestamp).fromNow()}</td>
                    <td><a href={'https://avascan.info/blockchain/c/tx/' + item.transaction.id} target="_blank">View</a></td>
                    </tr>
                ))}
             </tbody>
            </table>
        </>
    )

    return(
        <>
          
            <DataParser />
        </>
    )
}