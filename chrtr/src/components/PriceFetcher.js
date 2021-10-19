import React, { useState, useEffect, useRef } from "react"
// Images
import downArrow from '../assets/images/down.svg'
import upArrow from '../assets/images/up.svg'
import settingsIcon from '../assets/images/settings_white_24dp.svg'
import closeIcon from '../assets/images/close_white_24dp.svg'
import editIcon from '../assets/images/edit_white_18dp.svg'
import infoIcon from '../assets/images/info_black_18dp.svg'
import clipboardIcon from '../assets/images/content_paste_white_18dp.svg'
import clipboardCheckIcon from '../assets/images/assignment_turned_in_white_18dp.svg'

import Searchbar, { TestBlock, SearchResults } from './Searchbar'


// Vendors
import moment from 'moment'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'
import queryString from 'query-string'
import _ from 'lodash'
import 'animate.css'
import ReactTooltip from 'react-tooltip'
import BigNumber from 'bignumber.js'
import { formatDistance } from 'date-fns'
import CopyToClipboard from "react-copy-to-clipboard"

// Utils 
import { formatMoney } from "../utils/formatmoney"
import tokens from "../utils/datafeed/tokenlist"
import joeTokenList from "../utils/datafeed/joe.tokenlist"
import { FillerLoadingData, FillerHeader } from "../utils/preloadElements"
import * as storage from '../utils/localstorage'
import getCandlestickData from "../utils/chartFetch"
import getMarketPairData from "../utils/marketPair"
import { shortenAddress, decimalFormatter, currencyFormatter}  from '../utils/helpers'

// Search attempt
import tokenList from "../utils/datafeed/tokenlist"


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
    const [chartData, setChartData] = useState()
    const [exchange, setExchange] = useState()
    const [currentAddress, setCurrentAddress] = useState()
    const [copied, setCopied] = useState()

    const displayList = [{ value: 10, label: 10 }, { value: 25, label: 25 }, { value: 50, label: 50 }, { value: 100, label: 100 }, { value: 250, label: 250 }, { value: 500, label: 500 }, { value: 750, label: 750 }, { value: 1000, label: 1000 }]
    const refreshList = [{ value: 10, label: 10 }, { value: 30, label: 30 }, { value: 60, label: 60 }, { value: 120, label: 120 }, { value: 180, label: 180 }]

    const node = useRef()

    const handleClickOutside = e => {
        // clicked in target
        if (node.current.contains(e.target)) {
          return
        }
        // outside click
        setMenuIsOpened(false)
      }
    
      const handleChange = () => {
        setMenuIsOpened(true)
      }
    
      useEffect(() => {
        if (isMenuOpened) {
          document.addEventListener("mousedown", handleClickOutside)
        } else {
          document.removeEventListener("mousedown", handleClickOutside)
        }
    
        return () => {
          document.removeEventListener("mousedown", handleClickOutside)
        }
      }, [isMenuOpened])

    useEffect(() => {
      if (copied !== undefined) {
        let cancelled = false
  
        setTimeout(() => {
          if (!cancelled) {
            setCopied(undefined)
          }
        }, 2000)
  
        return () => {
          cancelled = true
        }
      }
    }, [copied])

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
                
        
                let getToken0Info = res.data.swaps[0].pair.token0
                let getToken1Info = res.data.swaps[1].pair.token1
        
                setToken0({ id: getToken0Info.id, name: getToken0Info.name, symbol: getToken0Info.symbol })
                setToken1({ id: getToken1Info.id, name: getToken1Info.name, symbol: getToken1Info.symbol })
        
                // Set title
                document.title = `${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.io - Track the order flow on Avalanche`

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

                // all finished loading
                setIsLoading(false)
                
            }).catch((err) => {
                console.log(err)
                setAppError({ status: true, message: "Err: 3005. Refresh the webpage." })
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

        if(isLoading) {
            return <>
                <span className="token-side__info"><div className="skeleton">buys 30</div></span>
                <span className="totalswaps"><div className="skeleton">$137,025.02</div></span>
            </>
        }

        const DISPLAY_CONDITIONS = (storage.loadStorageState('orderSize') === undefined ? minUSDSize : storage.loadStorageState('orderSize')) 

        const swapEntries = items.swaps
        const countTotalSwapsEntries = swapEntries.filter(swap => 
                swap.amountUSD > DISPLAY_CONDITIONS && (side === "sell" 
                ? swap.isSell 
                : swap.isBuy) && swap.amountUSD) 

        const totalSwaps = countTotalSwapsEntries.map(count => count.amountUSD).reduce((prevVal, currentVal) => prevVal + Number(currentVal), 0)
        
        return <>
            <span className="token-side__info">{placeholder} {countTotalSwapsEntries.length} </span>
            <span className="totalswaps">${formatMoney(totalSwaps)}</span>
        </>
    }

    const TradeSelectSize = () => {

        console.log("Selecting...")

        return (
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
                    return <option key={item.value} value={item.value}>{item.label}</option>
                })}
            </select>
        )
    }

    const TradeSideSelect = () =>  {

        return <>
                <select 
                    className={`input-field ${storage.loadStorageState('tradeSide') === undefined ? tradeSide : storage.loadStorageState('tradeSide')}`}
                    value={storage.loadStorageState('tradeSide') === undefined ? tradeSide : storage.loadStorageState('tradeSide')}
                    onChange={e => {
                        setTradeSide(Number(e.target.value))
                        storage.setStorageState('tradeSide', Number(e.target.value))
                    }}
                >
                    {["Both", "Buys", "Sells"].map((side, key) => { 
                        return <option key={key} value={key}>{side}</option>
                    })}
                </select>
            </>
    }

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
                    return <option key={item.value} value={item.value}>{item.label}s</option>
                })}
            </select>
        </>
    )

    const customLabelPrompt = (address) => {
        const newLabel = prompt (`Enter a custom label for ${address}`)
        
        if(newLabel === null) {
            return
        }
            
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

        if(isLoading) {
            return <p>Loading ...</p>
        }

        let transactions = items.swaps
        const now = new Date()

        // Totals per address
        const countSwapsPerAddress = transactions.map(swapAddr => swapAddr.to) 
        const totalPerAddress = _.map(_.countBy(countSwapsPerAddress), (val, key) => ({ address: key, total: val }))

        // Custom labels
        const localStorageLabels = localStorage.getItem('customLabels')
        const labelStorage = JSON.parse(localStorageLabels)
        const customLabels = _.map(labelStorage)

        // The tradeside e.g. buy/sell/both, 1 = buy. 2 = sell, 0, both
        const showSide = storage.loadStorageState('tradeSide') === undefined ? tradeSide : storage.loadStorageState('tradeSide')

        return transactions
            .filter(f => (showSide === 1 ? f.isBuy : showSide === 2 ? f.isSell : showSide === 0 ? (f.isSell || f.isBuy) : undefined) 
                && f.amountUSD > (storage.loadStorageState('orderSize') === undefined ? minUSDSize : storage.loadStorageState('orderSize'))
            ).map((swap, key) => {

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

            return (
                <tr key={key} className={`_row row-${swap.swapSide} ${(isHighlight ? ' big' : '')}`}>
                    <td>{arrowDirection}</td>
                    <td>{currencyFormatter.format(swap.amountUSD)}</td>
                    <td>{decimalFormatter.format(executionPrice)}</td>
                    <td>{decimalFormatter.format(baseTokenAmount)}</td>
                    <td>{decimalFormatter.format(quoteTokenAmount)}</td>
                    <td>
                        <span className="edit" onClick={() => customLabelPrompt(swapAddress)}>
                            <img src={editIcon} alt="buy" className="editicon"/>
                        </span> 
                        <code className={customLabelAddr !== null ? 'custom' : ''}><a href={`https://debank.com/profile/${swapAddress}`} target="_blank" rel="noreferrer" className="address--link">{swapAddressShortened}</a> {swapsPerAddress}</code>
                    </td>
                    <td><span data-tip={moment.unix(swap.timestamp).format('LLLL')}>{formatDistance(now, new Date(swap.timestamp * 1000))}</span> ago</td>
                    <td><a href={'https://cchain.explorer.avax.network/tx/' + swap.transaction.id + '/token-transfers'}  target="_blank" rel="noreferrer">View</a></td>
                </tr>
            )     
        })
    }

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
            forceUpdate() // Need to find another way to not force it like this ..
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
                                        <span className={`exchange ${exchange === "trader joe" ? 'tj' : 'png'}`}>{exchange}</span>
                                        <div className="icons-wrapper">
                                            {joeTokenList.tokens.map((token, key) => {
                                                if(token.address.toLowerCase().includes(token0.id) || token.address.toLowerCase().includes(token1.id)) { 
                                                    return <img key={token.name + key} alt={token.name} width="25" height="25" className="small-icon" src={token.logoURI}/>
                                                }
                                                return null
                                            })}
                                        </div>
                                        <div className="price--coingecko">
                                            <span>${formatMoney(coinGeckoPrice.price)} </span>
                                            <span className={`pricechange ${Number(coinGeckoPrice.priceChange) < 0 ? 'negative' : 'positive'}`}>{(coinGeckoPrice.priceChange).toFixed(2)}%</span>
                                        </div>
                                    </div>
                                    <div className="col-md-6 col-xs-6 end-md end-xs">
                                        {  
                                            <div className="bookmark-wrapper">
                                               <div className={`box-bookmark ${bookmarkAddress === null ? 'green' : 'red'}`}>
                                                <span data-tip={bookmarkAddress === null ? 'Add to bookmarks' : 'Remove from bookmarks'} className={`animate__animated animate__fadeIn bookmark ${bookmarkAddress === null ? 'add' : 'remove'}`} 
                                                    onClick={() => AddBookmark(token0.symbol, token1.symbol, currentAddress, exchange)}
                                                    ></span>
                                                </div>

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
                                        <img className="copy-icon" alt="copy to clipboard" src={copied === token0.id ? clipboardCheckIcon : clipboardIcon} />
                                    </span> 
                                    
                                </CopyToClipboard>

                                <CopyToClipboard 
                                    text={token1.id} 
                                    onCopy={() => setCopied(token1.id)} 
                                >
                                    <span className="contract-information">
                                        {shortenAddress(token1.id)}
                                        <img className="copy-icon" alt="copy to clipboard" src={copied === token1.id ? clipboardCheckIcon : clipboardIcon} />
                                    </span> 
                                    
                                </CopyToClipboard>
                           </div>
                        </div>
                    </div>
                </div>
                <div className="chartarea"> <RenderLineChart /> </div>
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
                        <th>FROM 
                            <img src={infoIcon} alt="information" className="information--tooltip" data-tip="The number e.g. (2) represents the amount of transactions made by the address."/>
                            <ReactTooltip place="bottom" type="dark" effect="solid"/>
                        </th>
                        <th>TIME</th>
                        <th>TX</th>
                    </tr>
                </thead>
                <tbody> 
                    {isLoading ? <FillerLoadingData /> : <SwapData />}
                </tbody>
            </table>
        </div>
    )

    const BookmarksBlock = () => {
        const localStorageBookmarks = localStorage.getItem('bookmarks')
        const cBookmarks = JSON.parse(localStorageBookmarks)
        const lsBookmarks = _.map(cBookmarks)
    
        return (
            isBookmarksOpened ? 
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
                                            <span className={`token-exchange ${bookmark.exchange === "pangolin".toLowerCase() ? 'png' : 'tj'}`}>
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

                            {
                                storage.loadStorageState('bookmarks') === undefined || (storage.loadStorageState('bookmarks')).length === 0 ? 
                                    <div className="col-md-12 col-xs-12">
                                        <span className="token-address not-found bookmarks">
                                            You have no bookmarked addresses.
                                        </span>
                                    </div>
                                : ''
                            }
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
                                                <span className={`token-exchange ${token.exchange === "pangolin".toLowerCase() ? 'png' : 'tj'}`}>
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
                                                This address was not found in our search database. Try to visit it however.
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

    const RenderLineChart = () => {
        const data = chartData

        return (
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} >
                    <Area type="monotone" dataKey="close" stroke="#168fff" fill="#202020" />
                </AreaChart>
            </ResponsiveContainer>
        )
    }

    return(
        <> 
        { appError.status === true ? <ErrorState /> : 
            <>  
                <searchList />
                <SearchResults />
                {/* <TestBlock />
                <SearchResults />
                <p>plss ^^^^ </p>
                <Searchbar /> */}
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
                                {/* <input 
                                    value={filteredTokens}
                                    onChange={e => setFilterTokens(e.target.value.toLowerCase())}
                                    className="search-field" 
                                    type="text" 
                                    placeholder="Search token name or address" 
                                /> */}
                                <Searchbar details={tokenList}/> 
                            </div>

                            <div className="col-md col-xs col-end">
                               <div className="wrapper--settings">
                                    <div className="settings"> 
                                        <span className={`bookmarked ${!isBookmarksOpened ? 'animate__animated animate__fadeIn' : 'close animate__animated animate__fadeIn'}`} onClick={() => setBookmarksIsOpened(wasOpened => !wasOpened)}></span>
                                        <img src={settingsIcon} alt="buy" className="settings-icon" onClick={() => handleChange()}/>
                                    </div>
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

                {
                    isMenuOpened ? (
                        <div className="animate__animated animate__fadeIn animate__faster">
                        <div aria-hidden="true" className="fadeout"></div>
                        <div className="settingsmenu" ref={node}>
                            <img src={closeIcon} alt="buy" className="settings-icon close-modal" onClick={() => setMenuIsOpened(false)}/>
                            <span className="setting--text">Trade side</span>
                            <TradeSideSelect />

                            <span className="setting--text">Max. trades</span>
                            <TradeSelectSize />

                            <span className="setting--text">Min. $ order size to display</span>
                            <input
                                className="input-field"
                                type="text"
                                placeholder="10000"
                                value={
                                    storage.loadStorageState("orderSize") === undefined
                                    ? minUSDSize
                                    : storage.loadStorageState("orderSize")
                                }
                                onChange={(e) => {
                                    setMinUSDSize(Number(e.target.value));
                                    storage.setStorageState("orderSize", Number(e.target.value));
                                }}
                            />

                            <span className="setting--text">Highlight orders above $</span>
                            <input
                                className="input-field"
                                type="text"
                                value={
                                    storage.loadStorageState("highlightOrder") === undefined
                                    ? highlightOrderSize
                                    : storage.loadStorageState("highlightOrder")
                                }
                                placeholder="0"
                                onChange={(e) => {
                                    setHighlightOrderSize(Number(e.target.value));
                                    storage.setStorageState("highlightOrder", Number(e.target.value));
                                }}
                            />

                            <hr className="line" />
                            <span className="setting--text">Refresh rate</span>
                            <SelectInterval />

                            {Object.keys(localStorage).length === 0 ? (
                            ""
                            ) : (
                            <>
                                <hr className="line" />
                                <small
                                className="reset"
                                onClick={() => {
                                    localStorage.clear();
                                    forceUpdate();
                                    setDisplayTrades(100);
                                }}
                                >
                                Reset website defaults
                                </small>
                            </>
                            )}
                            <span className="setting--text twitter">
                                <a
                                    href="https://twitter.com/VirtualQuery"
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <span className="twitter-icon">
                                        <svg xmlns="https://www.w3.org/2000/svg" width="16" height="19" viewBox="0 0 22 19">
                                            <path id="twitter" fill="#CBD2E4" fillRule="evenodd" d="M22,3.24925943 C21.1916416,3.63076945 20.3213005,3.88876855 19.4083464,4.00404488 C20.3406702,3.41119547 21.0560542,2.47114483 21.3930855,1.35131808 C20.5201622,1.90025278 19.5555557,2.29960285 18.5250927,2.51368725 C17.7038212,1.58187072 16.5300227,1 15.230968,1 C12.7400364,1 10.7191407,3.1477068 10.7191407,5.7963163 C10.7191407,6.17233675 10.7578799,6.53737805 10.8353584,6.88869613 C7.08411092,6.68833495 3.75899517,4.7807872 1.53149012,1.87555088 C1.14280696,2.58642115 0.920701833,3.41119547 0.920701833,4.2894909 C0.920701833,5.95276278 1.71743871,7.42116305 2.92868446,8.28161795 C2.19005692,8.25828833 1.49275088,8.04008663 0.883254167,7.68327898 L0.883254167,7.74228965 C0.883254167,10.067028 2.43927933,12.0061395 4.50537083,12.445287 C4.12701758,12.5578187 3.72800358,12.6140844 3.31607696,12.6140844 C3.02553258,12.6140844 2.74144521,12.5852657 2.46639663,12.5289996 C3.04102838,14.4338027 4.70681475,15.821235 6.68251467,15.8582883 C5.138111,17.1455398 3.19081996,17.9126762 1.07694996,17.9126762 C0.712801375,17.9126762 0.352526625,17.8907188 0,17.8468041 C1.99765225,19.2054171 4.37107458,20 6.91882354,20 C15.2219288,20 19.7608735,12.6923079 19.7608735,6.35348513 C19.7608735,6.14488982 19.7569996,5.93629453 19.7492515,5.73181652 C20.6312145,5.05525455 21.3969594,4.21126742 22,3.24925943" transform="translate(0 -1)"></path>
                                        </svg>
                                    </span>
                               
                                    Created by <span>VQ</span>
                                </a>
                            </span>
                            </div>
                        </div>
                    ) : null
                    }

            </>
        }
        </>
    )
}

export default PriceFetcher