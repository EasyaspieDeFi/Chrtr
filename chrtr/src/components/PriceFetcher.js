import React, { useState, useEffect } from "react"
import moment from 'moment'


export function formatMoney(amount, decimalCount = 2, decimal = ".", thousands = ",") {
    try {
  
      decimalCount = Math.abs(decimalCount)
      decimalCount = isNaN(decimalCount) ? 2 : decimalCount
      
      const negativeSign = amount < 0 ? "-" : ""
      let i = parseInt(amount = Math.abs(Number(amount) || 0).toFixed(decimalCount), 0).toString()
      let j = (i.length > 3) ? i.length % 3 : 0
      
      return negativeSign + (j ? i.substr(0, j) + thousands : '') + i.substr(j).replace(/(\d{3})(?=\d)/g, "$1" + thousands) + (decimalCount ? decimal + Math.abs(amount - i).toFixed(decimalCount).slice(2) : "")
    }
    catch (e) {
      console.error(e)
    }
  
    return false
}

export const PriceFetcher = () => {

    const [items, setData] = useState()
    const [displayTrades, setDisplayTrades] = useState([])

    useEffect(() => {
          // init run?
          loadValues() 
        
        // interval
        const interval = setInterval(() => {
            loadValues() 
            console.log('Run again!')
          }, 10 * 1000)
          return () => clearInterval(interval)
    }, [])
    
    const maxTrades = 250
    const pngQuery = (address) => `{
        swaps(first: ${maxTrades}, orderBy: timestamp, orderDirection: desc,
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

    // Move to express.JS backend or whatever, don't want hardcoded calls in front-end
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
            setData(resp.data)
        }
    }

    // ideas;
    // - search input for specific addresses "from" (to in api)
    // - custom usd volume 
    // - custom highlight for "BIGTRADEUSD" (trade amount)
    // - current addresses are sliced atm, option to copy full address on click?
    // - Custom refresh interval; default 10/30sec?


    // temp hardcode to backtest, will add dynamic filter
    const USDVOLUME = 0
    const BIGTRADEUSD = 10000

    // More backtesting required.
    // Need to find another way to define what a buy/sell is, not sure if accurate but by the looks of it = 
    // If value is greater than 0 in "amount0In" its a sell swap || "amount0Out" is the counter pair
    // if value is greater than 0 in "amount0Out" its a buy swap || "amount1Out" is the counter pair
    const TotalBuys = () => {
        const total = items && items.swaps.filter(f => f.amountUSD > USDVOLUME).map(x => Number(x.amount0Out) > 0 && x.amountUSD).reduce((prevVal, currentVal) => prevVal + Number(currentVal), 0)
        return <p>Total buys: ${formatMoney(total)}</p>;
    }

    const TotalSells = () => {
        const total = items && items.swaps.filter(f => f.amountUSD > USDVOLUME).map(x => Number(x.amount0In) > 0 && x.amountUSD).reduce((prevVal, currentVal) => prevVal + Number(currentVal), 0)
        return <p>Total sells: ${formatMoney(total)}</p>;
    }

    const DataParser = () => (
        <>
            <div className="totals">
                <h4>Last {maxTrades} trades:</h4>
                <TotalBuys />
                <TotalSells />
            </div>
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
                {items && items.swaps.filter(f => f.amountUSD > USDVOLUME).map((item, k) => ( 
                    // Need to rewrite this one
                    <tr key={k} className={Number(item.amount0In) > 0 ? 'row row-sell' + (item.amountUSD > BIGTRADEUSD ? ' big' : '') : 'row row-buy' + (item.amountUSD > BIGTRADEUSD ? ' big' : '')}> 
                        <td>{Number(item.amount0In) > 0 ? 'SELL' : 'BUY' }</td>
                        <td>${formatMoney(item.amountUSD)}</td>
                        <td>{Number(item.pair.token1Price).toFixed(8)}</td>
                            <td>{
                                // sell
                                (Number(item.amount0In) > 0) ? Number(item.amount0In).toFixed(2) : Number(item.amount0Out).toFixed(2)
                            }</td>

                            <td>{
                                // buy
                                (Number(item.amount0Out) > 0) ? formatMoney(item.amount1In) : formatMoney(item.amount1Out)
                            }</td>

                        <td>{(item.to).slice(0, 9)+'...'}</td>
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