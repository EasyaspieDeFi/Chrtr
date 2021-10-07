import React, { useState, useEffect } from "react"
import moment from 'moment'
import { formatMoney } from "../utils/formatmoney"
import { createChart } from 'lightweight-charts'
import downArrow from '../assets/images/down.svg'
import upArrow from '../assets/images/up.svg'

export const PriceFetcher = () => {

    const [items, setData] = useState()
    const [chartData, setChartData] = useState([])
    const [isLoading, setIsLoading] = useState(true)

    const [minUSDSize, setMinUSDSize] = useState(0)
    const [highlightOrderSize, setHighlightOrderSize] = useState(10000)
    const [displayTrades, setDisplayTrades] = useState(250)

    const displayList = [{ value: 10, label: 10 }, { value: 50, label: 50 }, { value: 100, label: 100 }, { value: 250, label: 250 }, { value: 500, label: 500 }, { value: 750, label: 750 }, { value: 1000, label: 1000 }]

    useEffect(() => {
          // init run?
          loadValues() 
        
        // interval
        const interval = setInterval(() => {
            loadValues() 
            console.log('Run again!')
          }, 10 * 1000)
          return () => clearInterval(interval)
    }, [displayTrades, displayTrades]) // on last trades show
    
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

    // hardcoded test
    const swapList = [
        "0x7ec396ecbe2186bc7d624527c776a66c55aa86d6", // GB
        "0x454e67025631c065d3cfad6d71e6892f74487a15", // JOE
    ]

    // Move to express.JS backend or whatever, don't want hardcoded calls in front-end
    async function loadValues() {
        //setIsLoading(true)
        const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange'
        const response = await fetch(SG_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                query: joeQuery("0x454e67025631c065d3cfad6d71e6892f74487a15")
            })
        })

        const resp = await response.json()
        if (response.ok) {
            setData(resp.data)
            console.log(resp.data)
            setIsLoading(false)
        }
    }

    // ideas;
    // - search input for specific addresses "from" (to in api)
    // - current addresses are sliced atm, option to copy full address on click?
    // - Loading visualized
    // - If empty show NO RESULTS
    // - count sells/buys

    // More backtesting required.
    // Need to find another way to define what a buy/sell is, not sure if accurate but by the looks of it = 
    // If value is greater than 0 in "amount0In" its a sell swap || "amount0Out" is the counter pair
    // if value is greater than 0 in "amount0Out" its a buy swap || "amount1Out" is the counter pair
    const TotalBuys = () => {
        const total = !isLoading && items.swaps.filter(f => f.amountUSD > minUSDSize).map(x => Number(x.amount0Out) > 0 && x.amountUSD).reduce((prevVal, currentVal) => prevVal + Number(currentVal), 0)
        return <p>Total buys: ${formatMoney(total)}</p>;
    }

    const TotalSells = () => {
        const total = !isLoading && items.swaps.filter(f => f.amountUSD > minUSDSize).map(x => Number(x.amount0In) > 0 && x.amountUSD).reduce((prevVal, currentVal) => prevVal + Number(currentVal), 0)
        return <p>Total sells: ${formatMoney(total)}</p>;
    }

    const TradeSelectSize = () => (
        <>
            <select 
                value={displayTrades}
                onChange={e => {
                    setDisplayTrades(Number(e.target.value))
                    setIsLoading(true)
                }}
            >
                {displayList.map(item => { 
                    return <option key={item.value} value={item.value}>{item.label}</option>;
                })}
            </select>
        </>
    )

    const FillerLoadingData = () => (
       <>
            <tr key={Math.random()} className="Blocks-table-pending-api-data" aria-hidden={true}>
                <td><div className="skeleton">up</div></td>
                <td><div className="skeleton">$3,265,378.00</div></td>
                <td><div className="skeleton">0.0000716100</div></td>
                <td><div className="skeleton">-0.78%</div></td>
                <td><div className="skeleton">836.75680</div></td>
                <td><div className="skeleton">2.11%</div></td>
                <td><div className="skeleton">2.18%</div></td>
                <td><div className="skeleton">500,000,000.00</div></td>  
            </tr>  
       </>
    )

    const DataParser = () => (
        <>
            <div className="totals">
                <h4>Last {displayTrades} trades:</h4>
                <TotalBuys />
                <TotalSells />
            </div>
            <table>
                <thead>
                    <tr>
                        <th>SIDE</th>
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
                    {isLoading ? ( <FillerLoadingData />  ) 
                        : items.swaps.filter(f => f.amountUSD > minUSDSize).map((item, k) => ( 
                        <tr key={k} className={Number(item.amount0In) > 0 ? 'row row-sell' + (item.amountUSD > highlightOrderSize && highlightOrderSize !== 0 ? ' big' : '') : 'row row-buy' + (item.amountUSD > highlightOrderSize && highlightOrderSize !== 0 ? ' big' : '')}> 
                            <td>{(item.amountUSD > highlightOrderSize && highlightOrderSize !== 0) ? <span className="animate__animated animate__flash animate__slow">⭐</span> : Number(item.amount0In) > 0 ? <img src={downArrow} className="arrow down"/> : <img src={upArrow} className="arrow up"/>}</td>
                            <td>${formatMoney(item.amountUSD)}</td>
                            <td>{formatMoney(item.pair.token1Price, 8, ".", ",")}</td>
                            <td>{ (Number(item.amount0In) > 0) ? formatMoney(item.amount0In) : formatMoney(item.amount0Out) }</td>
                            <td>{ (Number(item.amount0Out) > 0) ? formatMoney(item.amount1In) : formatMoney(item.amount1Out) }</td>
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
        {/* {JSON.stringify(chartData)} */}
            <input 
                className="input-field" 
                type="text" 
                placeholder="USD threshold" 
                onChange={e => setMinUSDSize(Number(e.target.value))} 
            />

            <input 
                className="input-field" 
                type="text" 
                placeholder="Highlight threshold" 
                onChange={e => setHighlightOrderSize(Number(e.target.value))} 
            />

            <TradeSelectSize />
            <p>USD threshold: {minUSDSize}</p>
            <p>USD highlight: {highlightOrderSize}</p>
            <p>Display trades: {displayTrades}</p>
            <div id="chart"></div>
            <DataParser />
        </>
    )
}