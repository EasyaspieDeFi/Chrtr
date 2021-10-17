import React, { useState, useEffect } from "react"
// Images
import downArrow from '../assets/images/down.svg'
import upArrow from '../assets/images/up.svg'
import settingsIcon from '../assets/images/settings_white_24dp.svg'
import closeIcon from '../assets/images/close_white_24dp.svg'
import editIcon from '../assets/images/edit_white_18dp.svg'
import infoIcon from '../assets/images/info_black_18dp.svg'

import clipboardIcon from '../assets/images/content_paste_white_18dp.svg'
import clipboardCheckIcon from '../assets/images/assignment_turned_in_white_18dp.svg'

// Vendors
import moment from 'moment'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'
import queryString from 'query-string'
import _ from 'lodash'
import 'animate.css'
import ReactTooltip from 'react-tooltip'
// Utils 
import { formatMoney } from "../utils/formatmoney"
import tokens from "../utils/datafeed/tokenlist"
import joeTokenList from "../utils/datafeed/joe.tokenlist"
import { FillerLoadingData, FillerHeader } from "../utils/preloadElements"
import * as storage from '../utils/localstorage'
import getCandlestickData from "../utils/chartFetch"
import getMarketPairData from "../utils/marketPair"
import { shortenAddress, decimalFormatter, currencyFormatter}  from '../utils/shortenAddress'
// chart
// import Chart from 'kaktana-react-lightweight-charts'
// import { createChart } from 'lightweight-charts';

import BigNumber from 'bignumber.js'
import { formatDistance } from 'date-fns'
import CopyToClipboard from "react-copy-to-clipboard";


export const PriceFetcher = () => {

    const [items, setData] = useState()
    const [isLoading, setIsLoading] = useState(true)
    const [minUSDSize, setMinUSDSize] = useState(0)
    const [highlightOrderSize, setHighlightOrderSize] = useState(100000)
    const [displayTrades, setDisplayTrades] = useState(100)
    const [tradeSide, setTradeSide] = useState(0)
    const [isMenuOpened, setMenuIsOpened] = useState(false)
    const [isBookmarksOpened, setBookmarksIsOpened] = useState(false)
    const [refreshInterval, setRefreshInterval] = useState(30)
    const [coinGeckoPrice, setCoinGeckoPrice] = useState({ price: 0, priceChange: 0})
    const [filteredTokens, setFilterTokens] = useState('')
    const [, forceUpdate] = React.useReducer(x => x + 1, 0)

    const [appError, setAppError] = useState({ status: false, message: "", code: ""})

    const [token0, setToken0] = useState({ id: "", name: "", symbol: "" })
    const [token1, setToken1] = useState({ id: "", name: "", symbol: "" })

    const displayList = [{ value: 10, label: 10 }, { value: 50, label: 50 }, { value: 100, label: 100 }, { value: 250, label: 250 }, { value: 500, label: 500 }, { value: 750, label: 750 }, { value: 1000, label: 1000 }]
    const refreshList = [{ value: 10, label: 10 }, { value: 30, label: 30 }, { value: 60, label: 60 }, { value: 120, label: 120 }, { value: 180, label: 180 }]

    const [chartData, setChartData] = useState()
    const [exchange, setExchange] = useState()
    const [currentAddress, setCurrentAddress] = useState()

    const [copied, setCopied] = useState();

    useEffect(() => {
      if (copied !== undefined) {
        let cancelled = false;
  
        setTimeout(() => {
          if (!cancelled) {
            setCopied(undefined);
          }
        }, 2000);
  
        return () => {
          cancelled = true;
        };
      }
    }, [copied]);

    useEffect(() => {

        const parsed = queryString.parse(window.location.search)
        if(!parsed.symbol || !/0x[a-fA-F0-9]{40}/.test(parsed.symbol) || Object.keys(parsed).length === 0) {
            try {
                throw new Error('Invalid pair identifier: must be of format Ethereum Token Address')
            } catch (err) {
                return setAppError({ status: true, message: err.toString(), code: Object.keys(parsed).length === 0 ? 1 : 0 })
            }
        } 

        let tradeStorage = storage.loadStorageState('showTrades') === undefined ? displayTrades : storage.loadStorageState('showTrades')
        let refreshStorage = storage.loadStorageState('refreshInterval') === undefined ? refreshInterval : storage.loadStorageState('refreshInterval')

        setCurrentAddress(parsed.symbol)

        function getMarketPair() {
            const marketData = getMarketPairData(parsed.symbol, tradeStorage)
            marketData.then(res => {

                setExchange(res.data.exchange === undefined ? "trader joe" : res.data.exchange) 
                setData(res.data)
                
                setIsLoading(false)
        
                let getToken0Info = res.data.swaps[0].pair.token0
                let getToken1Info = res.data.swaps[1].pair.token1
        
                setToken0({ id: getToken0Info.id, name: getToken0Info.name, symbol: getToken0Info.symbol })
                setToken1({ id: getToken1Info.id, name: getToken1Info.name, symbol: getToken1Info.symbol })
        
                // Set title
                document.title = `${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.to`

                // Move
                async function getCoinGeckoPricing() {         
                    try {
                        let wavaxAddress = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"
                        let tokenContractAddress = res.data.swaps[0].pair.token0.id

                        // exclude wavax price fetch since it's most of the time the first pair.
                        let getPairPrice = tokenContractAddress.toLowerCase() === wavaxAddress.toLowerCase() ? res.data.swaps[0].pair.token1.id : res.data.swaps[0].pair.token0.id

                        const url = `https://api.coingecko.com/api/v3/coins/avalanche/contract/${getPairPrice}`
                        const response = await fetch(url)
            
                        await response.json().then((res) => {
                            setCoinGeckoPrice({ price: res.market_data.current_price.usd, priceChange: res.market_data.price_change_percentage_24h })
                        })
                    } catch (error) {
                        console.log("Could not fetch price")
                    }
                }
        
                getCoinGeckoPricing()
                
            }).catch((err) => {
                console.log(err)
                setAppError({ status: true, message: "Err: 3005 [server]" })
            })
        }

        getMarketPair()

        // interval, fetch new data
        const interval = setInterval(() => {
            getMarketPair()
        }, refreshStorage * 1000)
          
        return () => clearInterval(interval)

    }, [displayTrades, minUSDSize, refreshInterval])


    useEffect(() => {     

        getCandlestickData(token0.id, token1.id).then(res => {
            setChartData(res) 
        }).catch((err) => {
          console.log(err)
        })
        // eslint-disable-next-line
      }, [token0, token1]) 


      const CountTotals = ({ side, placeholder }) => {

        if(isLoading)
            return <>
                <span className="token-side__info"><div className="skeleton">buys 30</div></span>
                <span className="totalswaps"><div className="skeleton">$137,025.02</div></span>
            </>

        const DISPLAY_CONDITIONS = (storage.loadStorageState('orderSize') === undefined ? minUSDSize : storage.loadStorageState('orderSize')) 

        const swapEntries = items.swaps
        const countTotalSwapsEntries = swapEntries.filter(swap => 
                swap.amountUSD > DISPLAY_CONDITIONS && (side === "sell" 
                ? swap.isSell 
                : swap.isBuy) && swap.amountUSD) 

        const totalSwaps = countTotalSwapsEntries.map(count => count.amountUSD).reduce((prevVal, currentVal) => prevVal + Number(currentVal), 0)
        
        return <>
            <span className="token-side__info">{placeholder} {countTotalSwapsEntries.length} </span>
            <span className="totalswaps">${formatMoney(totalSwaps)} </span>
        </>
    }

    const TradeSelectSize = () => (
        <>
            <select 
                className="input-field" 
                value={storage.loadStorageState('showTrades') === undefined ? displayTrades : storage.loadStorageState('showTrades')}
                onChange={e => {
                    setDisplayTrades(Number(e.target.value))
                    storage.setStorageState('showTrades', Number(e.target.value))
                    setIsLoading(true)
                }}
            >
                {displayList.map(item => { 
                    return <option key={item.value} value={item.value}>{item.label}</option>;
                })}
            </select>
        </>
    )

    const TradeSideSelect = () => (
        <>
            <select 
                className="input-field" 
                value={storage.loadStorageState('tradeSide') === undefined ? tradeSide : storage.loadStorageState('tradeSide')}
                onChange={e => {
                    setTradeSide(Number(e.target.value))
                    storage.setStorageState('tradeSide', Number(e.target.value))
                }}
            >
                {["Both", "Buys", "Sells"].map((side, key) => { 
                    return <option key={key} value={key}>{side}</option>;
                })}
            </select>
        </>
    )

    const SelectInterval = () => (
        <>
            <select 
                className="input-field" 
                value={storage.loadStorageState('refreshInterval') === undefined ? refreshInterval : storage.loadStorageState('refreshInterval')}
                onChange={e => {
                    setRefreshInterval(Number(e.target.value))
                    storage.setStorageState('refreshInterval', Number(e.target.value))
                }}
            >
                {refreshList.map(item => { 
                    return <option key={item.value} value={item.value}>{item.label}s</option>;
                })}
            </select>
        </>
    )

    const customLabelPrompt = (address,) => {
        const newLabel = prompt (`Enter a custom label for ${address}`)
        
        if(newLabel === null) 
            return

        addCustomLabel(address, newLabel)
        forceUpdate()
    }

    const addCustomLabel = (address, label) => {

        const savedLabels = JSON.parse(localStorage.getItem('customLabels')) || []
        
        const newLabel = {
            'address': address,
            'customlabel': label,
        }

        const resetLabel = label
        const indexExisitingLabel = savedLabels.findIndex(addr => addr.address === address)
        
        if(indexExisitingLabel !== -1) {
        
            if(resetLabel === "") {
                savedLabels.splice(indexExisitingLabel, 1)
                return localStorage.setItem('customLabels', JSON.stringify(savedLabels))
            }

            savedLabels.splice(indexExisitingLabel, 1)
        }

        savedLabels.push(newLabel)
        localStorage.setItem('customLabels', JSON.stringify(savedLabels))
    }
    

    const SwapData = () => {

        let transactions = items.swaps
        const now = new Date()

        // Totals per address
        const countSwapsPerAddress = transactions.map(swapAddr => swapAddr.to) 
        const totalPerAddress = _.map(_.countBy(countSwapsPerAddress), (val, key) => ({ address: key, total: val }))

        // Custom labels
        const localStorageLabels = localStorage.getItem('customLabels')
        const labelStorage = JSON.parse(localStorageLabels)
        const customLabels = _.map(labelStorage)

        return transactions.filter(f => f.amountUSD > (storage.loadStorageState('orderSize') === undefined ? minUSDSize : storage.loadStorageState('orderSize'))).map((swap, key) => {

            const countByAddress = totalPerAddress.reduce((counter, obj) => obj.address === swap.transaction.swaps[swap.transaction.swaps.length - 1].to && obj.total > 1 ? obj.total : counter, 0)
            const swapsPerAddress= countByAddress > 1 ? `(${countByAddress})` : ''

            let customLabelAddr = null
            customLabels.map(cLabel => {
                if(cLabel.address === swap.transaction.swaps[swap.transaction.swaps.length - 1].to) {
                    return customLabelAddr = cLabel.customlabel
                }

                return null
            })

            // base amount 
            const baseTokenAmount = swap.amount0Out !== "0" ? swap.amount0Out : swap.amount0In
            const quoteTokenAmount = swap.amount1Out !== "0" ? swap.amount1Out : swap.amount1In
            const executionPrice = baseTokenAmount !== "0" ? new BigNumber(quoteTokenAmount).dividedBy(new BigNumber(baseTokenAmount)).toString() : undefined
            
            const isHighlight = swap.amountUSD > (storage.loadStorageState('highlightOrder') === undefined 
                                ? highlightOrderSize 
                                    : storage.loadStorageState('highlightOrder')) && (storage.loadStorageState('highlightOrder') === undefined 
                                    ? highlightOrderSize : storage.loadStorageState('highlightOrder')) !== 0 

            const swapSymbol0 = swap.amount0In === "0" ? swap.pair.token1.symbol : swap.pair.token0.symbol 
            const swapSymbol1 = swap.amount1Out === "0" ? swap.pair.token0.symbol: swap.pair.token1.symbol

            const swapDirection = `Sold ${swapSymbol0} for ${swapSymbol1}`
            const arrowDirection = swap.isSell ? <img data-tip={`${swapDirection}`} src={downArrow} alt="sell" className="arrow down"/> : swap.isBuy ? <img data-tip={`${swapDirection}`} src={upArrow} alt="buy" className="arrow up"/> : 'LP'

            // Swap.to and custom labels
            const swapAddress = swap.transaction.swaps[swap.transaction.swaps.length - 1].to
            const swapAddressShortened = customLabelAddr === null ? shortenAddress(swapAddress) : customLabelAddr

            // The tradeside e.g. buy/sell/both, 1 = buy. 2 = sell, 0, both
            const showSide = storage.loadStorageState('tradeSide') === undefined ? tradeSide : storage.loadStorageState('tradeSide')
            const displaySwapDirection = showSide === 1 ? swap.isBuy : showSide === 2 ? swap.isSell : showSide === 0 ? (swap.isSell || swap.isBuy) : undefined

            return (
                displaySwapDirection && <tr key={key} className={`_row row-${swap.swapSide} ${(isHighlight ? ' big' : '')}`}>
                    <td>{arrowDirection}</td>
                    <td>{currencyFormatter.format(swap.amountUSD)}</td>
                    <td>{decimalFormatter.format(executionPrice)}</td>
                    <td>{decimalFormatter.format(baseTokenAmount)}</td>
                    <td>{decimalFormatter.format(quoteTokenAmount)}</td>
                    <td>
                        <span className="edit" onClick={() => customLabelPrompt(swapAddress)}>
                            <img src={editIcon} alt="buy" className="editicon"/>
                        </span>
                        <code className={customLabelAddr !== null ? 'custom' : ''}><a href={'https://debank.com/profile/' + swapAddress} target="_blank" rel="noreferrer" className="address--link">{swapAddressShortened}</a> {swapsPerAddress}</code>
                    </td>

                    <td><span data-tip={moment.unix(swap.timestamp).format('LLLL')}>{formatDistance(now, new Date(swap.timestamp * 1000))}</span> ago</td>
                    <td><a href={'https://cchain.explorer.avax.network/tx/' + swap.transaction.id + '/token-transfers'}  target="_blank" rel="noreferrer">View</a></td>
                </tr>
            )     
        })
    }

    // const SwapData = () => {

    //     let swaps = items.swaps

    //     const countSwapsPerEntity = swaps.map(swapAddr => swapAddr.to) 
    //     const totalCountPerEntity = _.map(_.countBy(countSwapsPerEntity), (val, key) => ({ address: key, total: val }))

    //     const localStorageLabels = localStorage.getItem('customLabels')
    //     const labelStorage = JSON.parse(localStorageLabels)
    //     const customLabels = _.map(labelStorage)

    //     return swaps.filter(f => f.amountUSD > (storage.loadStorageState('orderSize') === undefined ? minUSDSize : storage.loadStorageState('orderSize'))).map((swap, key) => {

    //         let countByAddress = null
    //         totalCountPerEntity.map(swapCount => {
    //             if(swapCount.address === swap.transaction.swaps[swap.transaction.swaps.length - 1].to && swapCount.total > 1) { 
    //                 return countByAddress = swapCount.total
    //             }

    //             return null
    //         })

    //         let customLabelAddr = null
    //         customLabels.map(cLabel => {
    //             if(cLabel.address === swap.transaction.swaps[swap.transaction.swaps.length - 1].to) {
    //                 return customLabelAddr = cLabel.customlabel
    //             }

    //             return null
    //         })
            
    //         const aIn = swap.amount0In !== '0' 
    //         const aOut = swap.amount0Out !== '0'
    //         const bIn = swap.amount1In !== '0'
    //         const bOut = swap.amount1Out !== '0' 

    //         const usdTradeValue = swap.amountUSD

    //         // a is the base pair, if on swap a is sent and b === 0 than it's a buy swap.
    //         const isBuy = aOut && bIn && !aIn && !bOut
    //         const isSell = !aOut && !bIn && aIn && bOut
    //         const isAddBoth = aOut && bOut && aIn && bIn // sometimes there's a "add" swap which add both a / b pairs (for example in a liquidity pool)

    //         // New attempt
    //         const amount0In = new BigNumber(swap.amount0In)
    //         const amount1In = new BigNumber(swap.amount1In)
    //         const amount0Out = new BigNumber(swap.amount0Out)
    //         const amount1Out = new BigNumber(swap.amount1Out)
    //         // wavax pair
    //         const token0 = swap.pair.token0.id.toLowerCase() === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7".toLowerCase() ? swap.pair.token1.id : swap.pair.token0.id
    //         const direction = (
    //             (token0 === swap.transaction.swaps[0].pair.token0.id && !amount0Out.eq(0)) ||
    //             (token0 !== swap.transaction.swaps[0].pair.token0.id && !amount1Out.eq(0))) ? "buy" : "sell"

    //         // eslint-disable-next-line
    //         const type = isBuy ? 'buy' : isSell ? 'sell' : isAddBoth ? 'borrow-both' : '[liq pool]'

    //         // !== 0 check to prevent from every swap being highlighted on input reset (defaults to 0)
    //         const isHighlight = usdTradeValue > (storage.loadStorageState('highlightOrder') === undefined ? highlightOrderSize : storage.loadStorageState('highlightOrder')) &&  (storage.loadStorageState('highlightOrder') === undefined ? highlightOrderSize : storage.loadStorageState('highlightOrder')) !== 0 

    //         const baseAmount = aOut ? swap.amount0Out : swap.amount0In
    //         const quoteAmount = bOut ? swap.amount1Out : swap.amount1In
    //         const executionTimestamp = moment.unix(swap.timestamp).fromNow()
    //         const swapAddress = swap.transaction.swaps[swap.transaction.swaps.length - 1].to //swap.to
    //         const swapAddressShortened = customLabelAddr === null ? swapAddress.substr(0, 5) + "..." + swapAddress.substr(-3) : customLabelAddr
    //         const swapPerEntity = countByAddress > 1 ? `(${countByAddress})` : ''
    //         //const executionPrice = baseAmount !== '0' ? (Number(quoteAmount) / Number(baseAmount)).toString() : undefined

    //         const executionPrice = baseAmount !== '0' ? new BigNumber(quoteAmount).dividedBy(baseAmount).toString() : undefined
    //         const showSide = storage.loadStorageState('tradeSide') === undefined ? tradeSide : storage.loadStorageState('tradeSide')

    //         let displaySwapDirection = showSide === 1 ? direction === 'buy' : showSide === 2 ? direction === 'sell' : showSide === 0 ? (direction === 'sell' || direction === 'buy') : undefined
    //         // <tr key={key} className={isSell ? '_row row-sell' + (isHighlight ? ' big' : '') : isBuy ? '_row row-buy' + (isHighlight ? ' big' : '') : '_row lp'}>      
    //         // {direction} -{token0} 
            
    //         let directionSwapped = direction === 'sell' ? '_row row-sell' + (isHighlight ? ' big' : '') : direction === 'buy' ? '_row row-buy' + (isHighlight ? ' big' : '') : '_row lp'
    //         let arrowDirection = direction === "sell" ? <img src={downArrow} alt="sell" className="arrow down"/> : direction === "buy" ? <img src={upArrow} alt="buy" className="arrow up"/> : 'LP' 
            
    //         // Some pairs seem to be different, temp fix
    //         const reversedPairs = ["0x454e67025631c065d3cfad6d71e6892f74487a15", "0xb5c9e891AF3063004a441BA4FaB4cA3D6DEb5626", "0xd7538cabbf8605bde1f4901b47b8d42c61de0367", "0x113f413371fc4cc4c9d6416cf1de9dfd7bf747df"]
    //         let checkReversed = reversedPairs.includes(queryString.parse(window.location.search).symbol)
            
    //         if(checkReversed) {
    //             directionSwapped = isSell ? '_row row-sell' + (isHighlight ? ' big' : '') : isBuy ? '_row row-buy' + (isHighlight ? ' big' : '') : '_row lp'
    //             arrowDirection = isSell ? <img src={downArrow} alt="sell" className="arrow down"/> : isBuy ? <img src={upArrow} alt="buy" className="arrow up"/> : 'LP'
    //             displaySwapDirection = showSide === 1 ? isBuy : showSide === 2 ? isSell : showSide === 0 ? (isSell || isBuy) : undefined
    //         }

    //         return displaySwapDirection && <tr key={key} className={directionSwapped}>      
    //             <td>{arrowDirection}</td>
    //             <td>${formatMoney(usdTradeValue)}</td>
    //             <td>{formatMoney(executionPrice, 8, ".", ",")}</td>
    //             <td>{formatMoney(quoteAmount)}</td>
    //             <td>{formatMoney(baseAmount, 8, ".", ",")} </td>
    //             <td title={swapAddress}>
    //                 <span className="edit" onClick={() => customLabelPrompt(swapAddress)}>
    //                     <img src={editIcon} alt="buy" className="editicon"/>
    //                 </span>
    //                 <code className={customLabelAddr !== null ? 'custom' : ''}><a href={'https://debank.com/profile/' + swapAddress} target="_blank" rel="noreferrer" className="address--link">{swapAddressShortened}</a> {swapPerEntity}</code>
    //             </td>
    //             <td>{executionTimestamp}</td>
    //             <td><a href={'https://cchain.explorer.avax.network/tx/' + swap.transaction.id + '/token-transfers'}  target="_blank" rel="noreferrer">View</a></td>
    //         </tr>
    //     })
    // }

    const AddBookmark = (tokenPair1, tokenPair2, tokenAddress, exchange) => {

        const savedBookmarks = JSON.parse(localStorage.getItem('bookmarks')) || []
        
        const newBookmark = {
            'address': tokenAddress,
            'pair1': tokenPair1,
            'pair2': tokenPair2,
            'exchange': exchange
        }

        const indexExisitingBookmark = savedBookmarks.findIndex(addr => addr.address === tokenAddress)
        
        if(indexExisitingBookmark !== -1) {       
            savedBookmarks.splice(indexExisitingBookmark, 1)
            forceUpdate()
            return localStorage.setItem('bookmarks', JSON.stringify(savedBookmarks))
        }

        savedBookmarks.push(newBookmark)
        localStorage.setItem('bookmarks', JSON.stringify(savedBookmarks))
        forceUpdate()
    }

    const TokenInformation =  () => {
        
        if(isLoading)
            return <FillerHeader />
        
        const localStorageBookmarks = localStorage.getItem('bookmarks')
        const cBookmarks = JSON.parse(localStorageBookmarks)
        const lsBookmarks = _.map(cBookmarks)
    
        let bookmarkAddress = null
        lsBookmarks.map(bookmark => {
            if(bookmark.address === currentAddress) {
                return bookmarkAddress = bookmark.address
            }
    
            return null
        })

        return (        
           <div className="dotted">
                <div className="wrap container-fluid">
                    <div className="row"> 
                        <div className="col-md-12 col-xs-12">
                           <div className="token--information">
                                <div className="row">
                                    <div className="col-md-6 col-xs-6">
                                        <span className={exchange === "trader joe" ? 'exchange tj' : 'exchange png'}>{exchange}</span>
                                        <div className="icons-wrapper">
                                            {joeTokenList.tokens.map((token, key) => {
                                                if(token.address.toLowerCase().includes(token0.id) || token.address.toLowerCase().includes(token1.id)) { 
                                                    return <img key={token.name + key} alt={token.name} width="25" height="25" className="small-icon" src={token.logoURI}></img> 
                                                }
                                                return null
                                            })}
                                        </div>
                                        <div className="price--coingecko">
                                            <span>${formatMoney(coinGeckoPrice.price)} </span>
                                            <span className={Number(coinGeckoPrice.priceChange) < 0 ? 'pricechange negative' : 'pricechange positive'}>{(coinGeckoPrice.priceChange).toFixed(2)}%</span>
                                        </div>
                                    </div>
                                    <div className="col-md-6 col-xs-6 end-md end-xs">
                                        {  
                                            <div className="bookmark-wrapper">
                                                <span data-tip={bookmarkAddress === null ? 'Add to bookmarks' : 'Remove from bookmarks'} className={bookmarkAddress === null ? 'animate__animated animate__fadeIn bookmark add' : 'animate__animated animate__fadeIn bookmark remove'} 
                                                onClick={() => AddBookmark(token0.symbol, token1.symbol, currentAddress, exchange)}
                                                ></span>

                                            </div>
                                        }
                                    </div>
                                </div>
                                <h2>{token0.symbol}-{token1.symbol}</h2>
                                

                                <CopyToClipboard 
                                    text={token0.id} 
                                    onCopy={() => setCopied(token0.id)} 
                                >
                                    <span className="contract-information">
                                        {shortenAddress(token0.id)}
                                        <img className="copy-icon" src={copied === token0.id ? clipboardCheckIcon : clipboardIcon} />
                                    </span> 
                                    
                                </CopyToClipboard>

                                <CopyToClipboard 
                                    text={token1.id} 
                                    onCopy={() => setCopied(token1.id)} 
                                >
                                    <span className="contract-information">
                                        {shortenAddress(token1.id)}
                                        <img className="copy-icon" src={copied === token1.id ? clipboardCheckIcon : clipboardIcon} />
                                    </span> 
                                    
                                </CopyToClipboard>


                           </div>
                        </div>
                    </div>
                </div>
                {/* <div className="chartarea"> <RenderLineChart /> </div> */}
           </div>
        )
    }

    const DataParser = () => (
        <div className="rtable">
            <table>
                <thead>
                    <tr>
                        <th>SIDE</th>
                        <th>TOTAL USD</th>
                        <th>PRICE</th>
                        <th>AMOUNT ({token0.symbol})</th>
                        <th>TOTAL {token1.symbol}</th>
                        <th>FROM <img src={infoIcon} alt="information" className="information--tooltip" data-tip="The number represents the amount of transactions made by the address."></img><ReactTooltip place="bottom" type="dark" effect="solid"/></th>
                        <th>TIME</th>
                        <th>TX</th>
                    </tr>
                </thead>
                <tbody> 
                    {isLoading ?  <FillerLoadingData />  : <SwapData />}
                </tbody>
            </table>
        </div>
    )

    const BookmarksBlock = () => {
        const localStorageBookmarks = localStorage.getItem('bookmarks')
        const cBookmarks = JSON.parse(localStorageBookmarks)
        const lsBookmarks = _.map(cBookmarks)
    
        return (
            (isBookmarksOpened && storage.loadStorageState('bookmarks') !== undefined && (storage.loadStorageState('bookmarks')).length !== 0 ) ?
               <div className="searchresults no-padding">
                <ul>
                    <div className="wrap container-fluid">
                        <div className="row">
                            <div className="col-md-12 col-xs-12">
                                <span className="bookmarked-title">
                                    <span className="bookmark-icon_small"></span>
                                    <span className="title">Bookmarked</span>
                                </span>
                            </div>
                            { lsBookmarks.map((bookmark, key) => (
                                <div className="col-md-4 col-xs-12" key={key}>
                                    <li>
                                        <a href={'?symbol=' + bookmark.address}>
                                            <span className={bookmark.exchange === "pangolin".toLowerCase() ? 'token-exchange png' : 'token-exchange tj'}>
                                                {bookmark.exchange}
                                            </span>
                                            <span className="token-name">
                                                {bookmark.pair1.toUpperCase()}/{bookmark.pair2.toUpperCase()}
                                            </span>
                                            <span className="token-address">
                                                {bookmark.address}
                                            </span>
                                        </a>
                                    </li>
                                </div>
                            ))}
                        </div>
                    </div>
                </ul>
            </div> : ''
        )
    }

    const SearchBlock = () => (
       <>
            {filteredTokens ? 
                <div className="searchresults">
                   <ul>
                        <div className="wrap container-fluid">
                            <div className="row">
                            { tokens.filter(t => t.address.toLowerCase().includes(filteredTokens.toLowerCase()) || t.name.toLowerCase().includes(filteredTokens.toLowerCase()) || filteredTokens === '')
                                .map((token, key) => (
                                    <div className="col-md-4 col-xs-12" key={key}>
                                        <li>
                                            <a href={'?symbol=' + token.address}>
                                                <span className={token.exchange === "pangolin".toLowerCase() ? 'token-exchange png' : 'token-exchange tj'}>
                                                    {token.exchange}
                                                </span>
                                                <span className="token-name">
                                                    {token.name.toUpperCase()}
                                                </span>
                                                <span className="token-address">
                                                    {token.address}
                                                </span>
                                            </a>
                                        </li>
                                    </div>
                                ))}
                            </div>
                        </div>
                        {
                            tokens.filter(t => t.address.toLowerCase().includes(filteredTokens.toLowerCase()) || t.name.toLowerCase().includes(filteredTokens.toLowerCase()) || filteredTokens === '').length === 0 
                            ? <li key={1}>
                            <a href={'?symbol=' + filteredTokens}>
                                <div className="wrap container-fluid">
                                    <div className="row middle-xs">
                                        <div className="col-md-12">
                                        <span className="token-address not-found">
                                            GO TO
                                        </span>
                                        <span className="token-name">
                                            {filteredTokens}
                                        </span>
                                        </div>
                                    </div>
                                </div>
                            </a>
                        </li>
                            : ''
                        }
                        
                    </ul>
                </div> : '' }
       </>
    )

    const ErrorState = () => {
        return appError.code === 1 ? window.location.href = '?symbol=0x454e67025631c065d3cfad6d71e6892f74487a15' :  <p>Could not fetch data ... {appError.message} </p>
    }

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

    const data = chartData && chartData
    const RenderLineChart = () => (
        <>       
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} >
                    <Area type="monotone" dataKey="close" stroke="#168fff" fill="#202020" />
                </AreaChart>
            </ResponsiveContainer>
        </>
    )

    return(
        <>  
        { appError.status === true ? <ErrorState /> : 
            <>  
                <header>
                    <div className="wrap container-fluid">
                        <div className="row around-md middle-md">
                            <div className="col-md-4 col-xs-4">
                                <h1>
                                    CHRTR
                                    <span className="alpha">Alpha</span>
                                </h1>
                            </div>
                            <div className="col-md-6 col-xs-6">
                                <input 
                                    value={filteredTokens}
                                    onChange={e => setFilterTokens(e.target.value.toLowerCase())}
                                    className="search-field" 
                                    type="text" 
                                    placeholder="Search token name or address" 
                                />
                            </div>

                            <div className="col-md col-xs col-end">
                               <div className="wrapper--settings">
                                <div className="settings"> 
                                        {storage.loadStorageState('bookmarks') !== undefined && (storage.loadStorageState('bookmarks')).length !== 0  && <span className={!isBookmarksOpened ? 'bookmarked animate__animated animate__fadeIn' : 'bookmarked close animate__animated animate__fadeIn'} onClick={() => setBookmarksIsOpened(wasOpened => !wasOpened)}></span> }
                                        <img src={!isMenuOpened ? settingsIcon : closeIcon} alt="buy" className="settings-icon" onClick={() => setMenuIsOpened(wasOpened => !wasOpened)}/>
                                    </div>
                                    { isMenuOpened ? 
                                        <div className="settingsmenu">
                                            <span className="setting--text">Trade side</span>
                                            <TradeSideSelect />
                                            <span className="setting--text">Min. order size</span>
                                            <input 
                                                className="input-field" 
                                                type="text" 
                                                placeholder="10000" 
                                                value={storage.loadStorageState('orderSize') === undefined ? minUSDSize : storage.loadStorageState('orderSize')}
                                                onChange={e => {
                                                    setMinUSDSize(Number(e.target.value)) 
                                                    storage.setStorageState('orderSize', Number(e.target.value))
                                                }} 
                                            />
                                            
                                            <span className="setting--text">Highlight orders above</span>
                                            <input 
                                                className="input-field" 
                                                type="text" 
                                                value={storage.loadStorageState('highlightOrder') === undefined ? highlightOrderSize : storage.loadStorageState('highlightOrder')}
                                                placeholder="0" 
                                                onChange={e => {
                                                    setHighlightOrderSize(Number(e.target.value))
                                                    storage.setStorageState('highlightOrder', Number(e.target.value))
                                                }} 
                                            />
                                            
                                            <span className="setting--text">Show trades</span>
                                            <TradeSelectSize />
                                            <hr className="line" />
                                            <span className="setting--text">Refresh rate</span>
                                            <SelectInterval />
                                            
                                            {Object.keys(localStorage).length === 0 ? '' : <><hr className="line" /><small className="reset" onClick={() => { 
                                                localStorage.clear()
                                                forceUpdate()
                                                setDisplayTrades(100)
                                            }}>Reset website defaults</small></>}
                                            <hr className="line" />
                                            <span className="setting--text twitter">
                                                <a href="https://twitter.com/VirtualQuery" target="_blank" rel="noreferrer">Created by VQ</a>
                                            </span>
                                        </div> 
                                    : null }

                                </div>
                            </div>
                        </div>
                    </div>
                </header>
                <BookmarksBlock />
                <SearchBlock />
                <TradeInformation />
                <TokenInformation />
                <DataParser />
            </>
        }
        </>
    )
}