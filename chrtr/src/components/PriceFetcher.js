import React, { useState, useEffect } from "react"
import moment from 'moment'
import { formatMoney } from "../utils/formatmoney"
import downArrow from '../assets/images/down.svg'
import upArrow from '../assets/images/up.svg'
import settingsIcon from '../assets/images/settings_white_24dp.svg'
import closeIcon from '../assets/images/close_white_24dp.svg'
import queryString from 'query-string'
import _ from 'lodash'


export const PriceFetcher = () => {

    const [items, setData] = useState()
    const [isLoading, setIsLoading] = useState(true)
    const [minUSDSize, setMinUSDSize] = useState(0)
    const [highlightOrderSize, setHighlightOrderSize] = useState(10000)
    const [displayTrades, setDisplayTrades] = useState(100)
    const [contractAddress, setMarketPair] = useState()
    const [isMenuOpened, setMenuIsOpened] = useState(false)

    // eslint-disable-next-line
    const [tokenList, setTokenList] = useState()
    const [appError, setAppError] = useState({ status: false, message: ""})

    const [token0, setToken0] = useState({ id: "", name: "", symbol: "" })
    const [token1, setToken1] = useState({ id: "", name: "", symbol: "" })

    const displayList = [{ value: 10, label: 10 }, { value: 50, label: 50 }, { value: 100, label: 100 }, { value: 250, label: 250 }, { value: 500, label: 500 }, { value: 750, label: 750 }, { value: 1000, label: 1000 }]
    
    useEffect(() => {

        // Parse 
        const parsed = queryString.parse(window.location.search)

        if(!parsed.symbol || !/0x[a-fA-F0-9]{40}/.test(parsed.symbol)) {
            try {
                throw new Error('Invalid pair identifier: must be of format Ethereum Token Address')
            } catch (err) {
                // could redirect to default pair
                return setAppError({ status: true, message: err.toString() })
            }
        } 

        async function fetchMarketPairData(marketPair, displayTradesMAX) {

            const API_URL = `api/${marketPair}/${displayTradesMAX}`
            console.log(API_URL)
            const response = await fetch(API_URL)
            await response.json().then(res => {
                setData(res.data)
                setIsLoading(false)

                let getToken0Info = res.data.swaps[0].pair.token0
                let getToken1Info = res.data.swaps[1].pair.token1

                setToken0({ id: getToken0Info.id, name: getToken0Info.name, symbol: getToken0Info.symbol })
                setToken1({ id: getToken1Info.id, name: getToken1Info.name, symbol: getToken1Info.symbol })

                // Set title
                document.title = `${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.to`

                setMarketPair(parsed.symbol)
            })
            .catch(() => console.error(`Failed fetching market swaps`))
        }

        // BUG
        // can't set parsed.symbol to a state, returns undefined on refresh..

        // todo;
        // max show stays on selection, last selection saved in localstorage

        fetchMarketPairData(parsed.symbol, displayTrades) 

        // interval, fetch new data
        const interval = setInterval(() => {
            fetchMarketPairData(parsed.symbol, displayTrades) 
            console.log('Run again!')
        }, 60 * 1000)
          
        return () => clearInterval(interval)

    }, [displayTrades, minUSDSize])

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
        
        
        return <p>
            <span className="token-side__info">{placeholder} {countTotalSwapsEntries.length} </span>
            <span className="totalswaps">${formatMoney(totalSwaps)} </span>
        </p>
    }

    const TradeSelectSize = () => (
        <>
            <select 
                className="input-field" 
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

        const countSwapsPerEntity = swaps.map(swapAddr => swapAddr.to)
        const totalCountPerEntity = _.map(_.countBy(countSwapsPerEntity), (val, key) => ({ address: key, total: val }))
       
        return swaps.filter(f => f.amountUSD > minUSDSize).map((swap, key) => {

            let countByAddress = null
            totalCountPerEntity.map(swapCount => {
                if(swapCount.address === swap.to && swapCount.total > 1) { 
                    return countByAddress = swapCount.total
                }

                return null
            })
            
            const aIn = swap.amount0In !== '0'
            const aOut = swap.amount0Out !== '0'
            const bIn = swap.amount1In !== '0'
            const bOut = swap.amount1Out !== '0'

            const usdTradeValue = swap.amountUSD

            // a is the base pair, if on swap a is sent and b === 0 than it's a buy swap.
            const isBuy = aOut && bIn && !aIn && !bOut
            const isSell = !aOut && !bIn && aIn && bOut
            const isAddBoth = aOut && bOut && aIn && bIn // sometimes there's a "add" swap which add both a / b pairs (for example in a liquidity pool)

            // eslint-disable-next-line
            const type = isBuy ? 'buy' : isSell ? 'sell' : isAddBoth ? 'borrow-both' : '[liq pool]'

            // !== 0 check to prevent from every swap being highlighted on input reset (defaults to 0)
            const isHighlight = usdTradeValue > highlightOrderSize && highlightOrderSize !== 0 

            const baseAmount = aOut ? swap.amount0Out : swap.amount0In
            const quoteAmount = bOut ? swap.amount1Out : swap.amount1In
            const executionTimestamp = moment.unix(swap.timestamp).fromNow()
            const swapAddress = swap.to
            const swapAddressShortened = swapAddress.substr(0, 5) + "..." + swapAddress.substr(-3)

            const swapPerEntity = countByAddress > 1 ? `(${countByAddress})` : ''

            // gets execution swap price
            const executionPrice = baseAmount !== '0' ? (Number(quoteAmount) / Number(baseAmount)).toString() : undefined
            
            return <tr key={key} className={isSell ? '_row row-sell' + (isHighlight ? ' big' : '') : isBuy ? '_row row-buy' + (isHighlight ? ' big' : '') : null}>      
                <td>{isHighlight ? <span className="animate__animated animate__flash animate__slow">⭐</span> : isSell ? <img src={downArrow} alt="sell" className="arrow down"/> : <img src={upArrow} alt="buy" className="arrow up"/>}</td>
                <td>${formatMoney(usdTradeValue)}</td>
                <td>{formatMoney(executionPrice, 8, ".", ",")}</td>
                <td>{formatMoney(baseAmount)} </td>
                <td>{formatMoney(quoteAmount)}</td>
                <td title={swapAddress}><code><a href={'https://debank.com/profile/' + swapAddress} target="_blank" rel="noreferrer" className="address--link">{swapAddressShortened}</a> {swapPerEntity}</code></td>
                <td>{executionTimestamp}</td>
                <td><a href={'https://avascan.info/blockchain/c/tx/' + swap.transaction.id} target="_blank" rel="noreferrer">View</a></td>
            </tr>
        })
    }

    const TokenInformation =  () => {
        
        if(isLoading)
            return <p>Loading ...</p>

        return (        
           <>
                <div className="wrap container-fluid">
                    <div className="row"> 
                        <div className="col-md-12 col-xs-12">
                           <div className="token--information">
                                <h2>{token0.symbol}-{token1.symbol}</h2>
                                <p class="contract-information">{token0.id} {token1.id}</p>
                           </div>
                        </div>
                    </div>
                </div>
           </>
        )
    }

    const DataParser = () => (
        <>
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

    // Export from other file, move!
    const tokens = [
        { name: "joe/wavax", address: "0x454e67025631c065d3cfad6d71e6892f74487a15" },
        { name: 'wavax/time', address: '0xf64e1c5b6e17031f5504481ac8145f4c3eab4917' },
        { name: 'joe/usdc.e', address: '0x67926d973cd8ee876ad210faaf7dffa99e414acf' },
        { name: 'joe/usdt.e', address: '0x1643de2efb8e35374d796297a9f95f64c082a8ce' },
    ]

    const [filteredTokens, setFilterTokens] = useState('')
    const SearchBlock = () => (
        
       <>
            {filteredTokens ? 
                <div className="searchresults">
                   <ul>
                        {filteredTokens && tokens.filter(t => t.address.toLowerCase().includes(filteredTokens.toLowerCase()) || t.name.toLowerCase().includes(filteredTokens.toLowerCase()) || filteredTokens === '').map((token, key) => (
                            <li key={key}>
                                <a href={'?symbol=' + token.address}>
                                    <div className="wrap container-fluid">
                                        <div className="row middle-xs">
                                            <div className="col-md-12">
                                                <span className="token-name">
                                                    {token.name.toUpperCase()}
                                                </span>
                                                <span className="token-address">
                                                    {token.address}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </a>
                            </li>
                        ))}
                    </ul>
                </div> : '' }
       </>
    )

    const ErrorState = () => (
        <p>Could not fetch data ... {appError.message} </p>
    )

    /* <h4>Last {displayTrades} trades:</h4> around-md middle-md */
    const TradeInformation = () => (
        <div className="totals">
            <div className="wrap container-fluid">
                <div className="row row--no-gutter "> 
                    <div className="col-md-6 col-xs-6 col--no-gutter">
                        <div className="buy-side">
                            <CountTotals placeholder="buys" side="buy" />
                        </div>
                    </div>
                    <div className="col-md-6 col-xs-6 col--no-gutter">
                        <div className="sell-side">
                            <CountTotals placeholder="Sells" side="sell" />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )

    return(
        <>  
        {appError.status === true ? <ErrorState /> : 
            <>  
                <header>
                    <div className="wrap container-fluid">
                        <div className="row around-md middle-md">
                            <div className="col-md-4 col-xs-4">
                                <h1>CHRTR</h1>
                            </div>
                            <div className="col-md-6 col-xs-6">
                                <input 
                                    value={filteredTokens}
                                    onChange={e => setFilterTokens(e.target.value.toLowerCase())}
                                    className="search-field" 
                                    type="text" 
                                    placeholder="Search token" 
                                />
                            </div>
                            <div className="col-md col-xs col-end">
                               <div className="wrapper--settings">
                                <div className="settings">
                                        <img src={!isMenuOpened ? settingsIcon : closeIcon} alt="buy" className="settings-icon" onClick={() => setMenuIsOpened(wasOpened => !wasOpened)}/>
                                    </div>
                                    { isMenuOpened ? 
                                        <div className="settingsmenu">
                                            <span className="setting--text">Min. order size</span>
                                            <input 
                                                className="input-field" 
                                                type="text" 
                                                placeholder="10000" 
                                                onChange={e => setMinUSDSize(Number(e.target.value))} 
                                            />
                                            
                                            <span className="setting--text">Highlight orders above</span>
                                            <input 
                                                className="input-field" 
                                                type="text" 
                                                value={highlightOrderSize}
                                                placeholder="0" 
                                                onChange={e => setHighlightOrderSize(Number(e.target.value))} 
                                            />
                                            
                                            <span className="setting--text">Show trades</span>
                                            <TradeSelectSize />
                                        </div> 
                                    : null }

                                </div>
                            </div>
                        </div>
                    </div>
                </header>
                <SearchBlock />
                <TradeInformation />
                <TokenInformation />
                <DataParser />
            </>
        }
        </>
    )
}