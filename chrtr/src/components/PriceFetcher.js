import React, { useState, useEffect } from "react"
import moment from 'moment'
import { formatMoney } from "../utils/formatmoney"
import downArrow from '../assets/images/down.svg'
import upArrow from '../assets/images/up.svg'


export const PriceFetcher = () => {

    const [items, setData] = useState()
    const [isLoading, setIsLoading] = useState(true)
    const [minUSDSize, setMinUSDSize] = useState(0)
    const [highlightOrderSize, setHighlightOrderSize] = useState(10000)
    const [displayTrades, setDisplayTrades] = useState(100)
    const [tokenList, setTokenList] = useState()

    const [token0, setToken0] = useState({
        id: "",
        name: "",
        symbol: "",
    })
    
    const [token1, setToken1] = useState({
        id: "",
        name: "",
        symbol: "",
    })

    const displayList = [{ value: 10, label: 10 }, { value: 50, label: 50 }, { value: 100, label: 100 }, { value: 250, label: 250 }, { value: 500, label: 500 }, { value: 750, label: 750 }, { value: 1000, label: 1000 }]

    useEffect(() => {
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

        // Move to express.JS backend or whatever, don't want hardcoded calls in front-end (LAST)
        async function loadValues() {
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

                // id, name, symbol
                let getToken0Info = resp.data.swaps[0].pair.token0
                let getToken1Info = resp.data.swaps[1].pair.token1
                await setToken0({
                    id: getToken0Info.id,
                    name: getToken0Info.name,
                    symbol: getToken0Info.symbol
                })

                await setToken1({
                    id: getToken1Info.id,
                    name: getToken1Info.name,
                    symbol: getToken1Info.symbol
                })
            }
        }

        loadValues() 

        // interval, fetch new data
        const interval = setInterval(() => {
            loadValues() 
            console.log('Run again!')
        }, 10 * 1000)
          
        return () => clearInterval(interval)

    }, [displayTrades, minUSDSize])

    
    // Fetch tokenlist
    useEffect(() => {
        async function loadTokenList() {
            const tokenList = await fetch('https://raw.githubusercontent.com/traderjoe-xyz/joe-tokenlists/main/joe.tokenlist.json')
            const resp = await tokenList.json()
            //console.log(resp)
            setTokenList(resp.tokens)
        }
        loadTokenList()
    }, [])
    

    // hardcoded test
    // eslint-disable-next-line
    const swapList = [
        "0x7ec396ecbe2186bc7d624527c776a66c55aa86d6", // GB
        "0x454e67025631c065d3cfad6d71e6892f74487a15", // JOEWAVAX
        "0x67926d973cd8ee876ad210faaf7dffa99e414acf", // JOE-USDC.e
        "0x1643de2efb8e35374d796297a9f95f64c082a8ce", // JOE-USDT.e
        "0xf64e1c5b6e17031f5504481ac8145f4c3eab4917" // WAVAXTIME
    ]

    // ideas;
    // - search input for specific addresses "from" (to in api)
    // - current addresses are sliced atm, option to copy full address on click?

    const CountTotals = ({ side, placeholder }) => {
        
        if(isLoading)
            return <p>Fetching data ...</p>

        const isSell = side === "sell" ? true : false

        const swapEntries = items.swaps
        const countTotalSwapsEntries = swapEntries.filter(swap => swap.amountUSD > minUSDSize && (isSell ? swap.amount0In : swap.amount0Out) > 0 && swap.amountUSD) 
        const totalSwaps = countTotalSwapsEntries.map(count => (isSell ? count.amount0In : count.amount0Out) > 0 && count.amountUSD).reduce((prevVal, currentVal) => prevVal + Number(currentVal), 0)
       
        return <p>{placeholder}: ${formatMoney(totalSwaps)} ({countTotalSwapsEntries.length})</p>;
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

    const SwapData = () => {

        let swaps = items.swaps
        return swaps.filter(f => f.amountUSD > minUSDSize).map((swap, key) => {
            
            const aIn = swap.amount0In !== '0'
            const aOut = swap.amount0Out !== '0'
            const bIn = swap.amount1In !== '0'
            const bOut = swap.amount1Out !== '0'

            const usdTradeValue = swap.amountUSD

            // a is the base pair, if on swap a is sent and b === 0 than it's a buy swap.
            // eslint-disable-next-line
            const isBuy = aOut && bIn && !aIn && !bOut
            const isSell = !aOut && !bIn && aIn && bOut
            const isAddBoth = aOut && bOut && aIn && bIn // sometimes there's a "add" swap which add both a / b pairs (for example in a liquidity pool)

            const type = isBuy ? 'buy' : isSell ? 'sell' : isAddBoth ? 'borrow-both' : '[liq pool]'

            // !== 0 check to prevent from every swap being highlighted on input reset (defaults to 0)
            const isHighlight = usdTradeValue > highlightOrderSize && highlightOrderSize !== 0 

            const baseAmount = aOut ? swap.amount0Out : swap.amount0In
            const quoteAmount = bOut ? swap.amount1Out : swap.amount1In
            const executionTimestamp = moment.unix(swap.timestamp).fromNow()
            const swapAddress = swap.to

            // gets execution swap price
            const executionPrice = baseAmount !== '0' ? (Number(quoteAmount) / Number(baseAmount)).toString() : undefined
            
            return <tr key={key} className={isSell ? 'row row-sell' + (isHighlight ? ' big' : '') : isBuy ? 'row row-buy' + (isHighlight ? ' big' : '') : null}>      
                {/* <td>{type}</td>                    */}
                <td>{isHighlight ? <span className="animate__animated animate__flash animate__slow">⭐</span> : isSell ? <img src={downArrow} alt="sell" className="arrow down"/> : <img src={upArrow} alt="buy" className="arrow up"/>}</td>
                <td>${formatMoney(usdTradeValue)}</td>
                <td>{formatMoney(executionPrice, 8, ".", ",")}</td>
                <td>{formatMoney(baseAmount)} </td>
                <td>{formatMoney(quoteAmount)}</td>
                <td title={swapAddress}>{(swapAddress).slice(0, 9)+'...'}</td>
                <td>{executionTimestamp}</td>
                <td><a href={'https://avascan.info/blockchain/c/tx/' + swap.transaction.id} target="_blank" rel="noreferrer">View</a></td>
            </tr>
        })
    }

    const TokenInformation =  () => {
        
        if(isLoading)
            return <p>Loading ...</p>

        // const address = "0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd"
        // let data = !isLoading && tokenList
        // console.log(data)

        return (
           <>
            <p>Hello</p>
            <p>{token0.symbol}-{token1.symbol}</p>
            <p>{token0.id} {token1.id}</p>
           </>
        )
    }

    const DataParser = () => (
        <>
            <div className="totals">
                <h4>Last {displayTrades} trades:</h4>
                <CountTotals placeholder="Total buys" side="buy" />
                <CountTotals placeholder="Total sells" side="sell" />
            </div>
            <table>
                <thead>
                    <tr>
                        <th>SIDE</th>
                        <th>TOTAL USD</th>
                        <th>PRICE (AVAX)</th>
                        <th>AMOUNT {token0.symbol}</th>
                        <th>TOTAL {token1.symbol}</th>
                        <th>FROM</th>
                        <th>TIME</th>
                        <th>TX</th>
                    </tr>
                </thead>
                <tbody> 
                    {isLoading ?  <FillerLoadingData />  : <SwapData />}
                </tbody>
            </table>
        </>
    )

    return(
        <>  
        <TokenInformation />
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