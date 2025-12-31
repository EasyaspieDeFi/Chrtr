import React, { useState, useEffect, useRef, useCallback } from "react"
// Images
import downArrow from '../assets/images/down.svg'
import upArrow from '../assets/images/up.svg'
import settingsIcon from '../assets/images/settings_white_24dp.svg'
import closeIcon from '../assets/images/close_white_24dp.svg'
// eslint-disable-next-line
import closeIconDonate from '../assets/images/close_white_24dpdonata.svg'
import editIcon from '../assets/images/edit_white_18dp.svg'
import infoIcon from '../assets/images/info_black_18dp.svg'
import clipboardIcon from '../assets/images/content_paste_white_18dp.svg'
import clipboardCheckIcon from '../assets/images/assignment_turned_in_white_18dp.svg'
import Searchbar from './Search/Search'
import reversedPairs from "../utils/static/reversedPairs"
import baseurl from '../config/baseurl'
// Vendors
import moment from 'moment'
import queryString from 'query-string'
import _ from 'lodash'
import 'animate.css'
import ReactTooltip from 'react-tooltip'
import BigNumber from 'bignumber.js'
import { formatDistance } from 'date-fns'
import CopyToClipboard from "react-copy-to-clipboard"
import axios from 'axios'

// Utils 
import { formatMoney } from "../utils/helpers/formatmoney"
import { FillerLoadingData, FillerHeader } from "./Preload/Preload.js"
import * as storage from '../utils/helpers/localstorage'

import { shortenAddress, decimalFormatter, currencyFormatter, currencyFormattervolume, refreshList, displayList }  from '../utils/helpers/helpers'
import { getTokenInfo, getMarketPairData, getPairStats } from "../utils/controllers/requests"

// Tradingview Lightweight chart
import Chart from "./TradingView/Chart"

export const PriceFetcher = () => {
    // Get chain from URL or default to ethereum
    const getChain = () => {
        const parsed = queryString.parse(window.location.search);
        const chain = parsed.chain || 'ethereum';
        return ['ethereum', 'hyperevm'].includes(chain.toLowerCase()) ? chain.toLowerCase() : 'ethereum';
    };

    const [items, setData] = useState()
    const [isLoading, setIsLoading] = useState(true)
    const [minUSDSize, setMinUSDSize] = useState(0)
    const [highlightOrderSize, setHighlightOrderSize] = useState(100000)
    const [displayTrades, setDisplayTrades] = useState(50) 
    const [tradeSide, setTradeSide] = useState(0)
    const [isMenuOpened, setMenuIsOpened] = useState(false)
    const [isBookmarksOpened, setBookmarksIsOpened] = useState(false)
    const [refreshInterval, setRefreshInterval] = useState(30)
    const [subgraphPrice, setSubgraphPrice] = useState({ price: 0, volume: 0, percentChange: 0})
    const [, forceUpdate] = React.useReducer(x => x + 1, 0) // forces DOM update
    const [appError, setAppError] = useState({ status: false, message: "", code: ""})
    const [token0, setToken0] = useState({ id: "", name: "", symbol: "" })
    const [token1, setToken1] = useState({ id: "", name: "", symbol: "" })
    const [currentAddress, setCurrentAddress] = useState()
    const [copied, setCopied] = useState()
    const [displayChart, setChartDisplay] = useState(true)

    const node = useRef()
    const donate = useRef()

    // Todo; implement from utils/controllers/requests.js
    const [joeTokenList, setJoeTokenList] = useState([])
    const fetchJoeTokenList = useCallback(
        async () => {
            const response = await axios.get(`${baseurl}/joe.tokenlist.json`) 
            const resp = await response.data
            // joe.tokenlist.json has a tokens property
            setJoeTokenList(resp.tokens || [])
        }, [])

    useEffect(() => {
        let controller = new AbortController()
        fetchJoeTokenList("once")
        return () => controller?.abort()
    }, [fetchJoeTokenList])

    // Todo; implement from utils/controllers/requests.js
    const [tokenList, setTokenList] = useState([])
    const fetchSearchTokenList = useCallback(
        async () => {
            const response = await axios.get(`${baseurl}/tokenlist.json`)
            const resp = await response.data
            // tokenlist.json is an array, not an object with tokens property
            const tokens = Array.isArray(resp) ? resp : (resp.tokens || [])
            setTokenList(tokens)
        }, [])

    useEffect(() => {
        let controller = new AbortController()
        fetchSearchTokenList("once")
        return () => controller?.abort()
    }, [fetchSearchTokenList])

    const [tokenHourlyStats, setTokenHourlyStats] = useState({ currTx: 0, currVol: 0, txChange: 0, volChange: 0 })
    const [showHourlyStats, setShowHourlyStats] = useState(false)

    const fetchHourlyTokens = useCallback(
        async () => {
            try {
                const parsed = queryString.parse(window.location.search)
                getPairStats(parsed.symbol).then(res => {

                    // No untrackedVolume was found so don't display anything
                    if(!res || !res.data || !res.data.pairs || res.data.pairs.length === 0) {
                        return
                    }

                    setShowHourlyStats(true)

                    let prevHourTX = res.data.pairs[0].hourData[1].txCount
                    let currHourTX = res.data.pairs[0].hourData[0].txCount
                    let prevHourVol = res.data.pairs[0].hourData[1].untrackedVolumeUSD
                    let currHourVol = res.data.pairs[0].hourData[0].untrackedVolumeUSD
                    
                    let txPerChange = prevHourTX === undefined ? 0 : (((currHourTX - prevHourTX) / prevHourTX) * 100).toFixed(2)
                    let volPerChange = prevHourVol === undefined ? 0 : (((currHourVol - prevHourVol) / prevHourVol) * 100).toFixed(2)

                    setTokenHourlyStats({
                        currTx: currHourTX,
                        currVol: currHourVol,
                        txChange: txPerChange,
                        volChange: volPerChange
                    })
        
                })
            } catch (error) {   
                console.log(error)
            }
        }, [])

    //fetchHourlyTokens
    useEffect(() => {
        let controller = new AbortController()
        fetchHourlyTokens("once")
        return () => controller?.abort()
    }, [fetchHourlyTokens])

    useEffect(() => {
        let refreshStorage = storage.loadStorageState('refreshInterval') === undefined ? refreshInterval : storage.loadStorageState('refreshInterval')

        const interval = setInterval(() => {
            fetchHourlyTokens("once")
        }, refreshStorage * 1000)

        return () => clearInterval(interval)
    }, [refreshInterval, fetchHourlyTokens])

    const [donationModal, setDonationModal] = useState(false)
    
    const handleClickOutside = e => {
        if (node.current.contains(e.target)) {
          return
        }

        setMenuIsOpened(false)
    }

      const handleClickOutsideDonation = e => {
        if (donate.current.contains(e.target)) {
          return
        }

        setDonationModal(false)
    }
    
    const handleChange = () => {
        setMenuIsOpened(true)
    }

    // eslint-disable-next-line
    const handleDonation = () => {
        setDonationModal(true)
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

      // donate
      useEffect(() => {
        if (donationModal) {
          document.addEventListener("mousedown", handleClickOutsideDonation)
        } else {
          document.removeEventListener("mousedown", handleClickOutsideDonation)
        }
    
        return () => {
          document.removeEventListener("mousedown", handleClickOutsideDonation)
        }
      }, [donationModal])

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

    // Default ETH/USDC pair on Uniswap V2 (Ethereum mainnet)
    const DEFAULT_ETH_USDC_PAIR = "0xb4e16d0168e52d35cacd2c6185b44281ec28c9dc";

    const fetchTrades = useCallback(
        async () => {
           const parsed = queryString.parse(window.location.search)
           const chain = getChain();
           
           // Use default ETH/USDC pair if no symbol provided
           let pairAddress = parsed.symbol;
           if(!pairAddress || !/0x[a-fA-F0-9]{40}/.test(pairAddress) || Object.keys(parsed).length === 0) {
               pairAddress = DEFAULT_ETH_USDC_PAIR;
           }
   
           let tradeStorage = storage.loadStorageState('showTrades') === undefined ? displayTrades : storage.loadStorageState('showTrades')
   
           setCurrentAddress(pairAddress)

           getMarketPairData(pairAddress, tradeStorage, chain).then(res => {
               if (res.length === 0) {
                   return Promise.reject(new Error("API returned (0) callbacks."))
               }
               setData(res.data)
               return res

           }).then(res => {

               const swaps = res.data?.swaps || []
               if (swaps.length === 0) {
                   return Promise.reject(new Error("No swaps returned."))
               }

               let getToken0Info = swaps[0]?.pair?.token0
               let getToken1Info = swaps[0]?.pair?.token1
       
               setToken0({ id: getToken0Info.id, name: getToken0Info.name, symbol: getToken0Info.symbol })
               setToken1({ id: getToken1Info.id, name: getToken1Info.name, symbol: getToken1Info.symbol })

            async function getSubGraphPrice() {         
                try {
                    // excluding fetching the price of stables usdc/usdt... and wavax can't be the base pair so it swaps token0 and token1 if wavax is the basepair E.g WAVAX/JOE becomes JOE/WAVAX
                    let excludeAddresses = ["0x130966628846bfd36ff31a822705796e8cb8c18d", "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664", "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"]
                    let tokenContractAddress = res.data.swaps[0].pair.token0.id
                    
                    let getPairPrice = excludeAddresses.includes(tokenContractAddress.toLowerCase()) ? res.data.swaps[0].pair.token1.id : res.data.swaps[0].pair.token0.id

                        getTokenInfo(getPairPrice).then(res => {
                        if (res.length === 0) {
                            return Promise.reject(new Error("API returned (0) callbacks."))
                        }
                        
                        // Check if token data exists before accessing
                        if (!res.data || !res.data.token || !res.data.token.dayData || res.data.token.dayData.length === 0) {
                            console.log("Token data not available")
                            return
                        }
                        
                        setSubgraphPrice({
                            price: res.data.token.dayData[0].priceUSD,
                            volume: res.data.token.dayData[0].volumeUSD,
                            percentChange: res.data.token.dayData[1] === undefined ? 0 : (((res.data.token.dayData[0].priceUSD - res.data.token.dayData[1].priceUSD) / res.data.token.dayData[1].priceUSD) * 100).toFixed(2)
                        })  
                        
                        // title
                        let titleFormat = reversedPairs.includes(parsed.symbol) ? `${getToken1Info.symbol}/${getToken0Info.symbol}` : `${getToken0Info.symbol}/${getToken1Info.symbol}`
                        document.title = `$${decimalFormatter.format(res.data.token.dayData[0].priceUSD)} ${titleFormat} | CHRTR.io - Track the order flow on Ethereum`
                    })

                } catch (error) {
                    document.title = `${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.io - Track the order flow on Avalanche`
                    console.log("Could not fetch price")
                }
            }

            getSubGraphPrice()

           // Everything is finished loading
           setIsLoading(false)
           }).catch((err) => {
               console.error("Cant fetch data")
           })
        }, [displayTrades])

    // Fetches all the trades made by given symbol (pair) ID
    useEffect(() => {
        let controller = new AbortController()
        fetchTrades("once")
        return () => controller?.abort()
    }, [displayTrades, minUSDSize, refreshInterval, fetchTrades])

    // UPDATE DATA EVERY [localStorage; refreshStorage]S
    useEffect(() => {
        let refreshStorage = storage.loadStorageState('refreshInterval') === undefined ? refreshInterval : storage.loadStorageState('refreshInterval')
        const interval = setInterval(() => {
            fetchTrades("update")
        }, refreshStorage * 1000)
        return () => clearInterval(interval)
    }, [displayTrades, minUSDSize, refreshInterval, fetchTrades])

    // Shows the total buys and sells in a given timeframe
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

    // Settings option, amount of trades to display
    const [ActiveTradeElement, setActiveTradeElement] = useState(storage.loadStorageState('showTrades') === undefined ? tradeSide : storage.loadStorageState('showTrades'))
    const TradeSelectPicker = () => {
        return (
            <>
                <div className="settings-clicker trades">
                    {displayList.map((side, key) => { 
                            return (
                                <div className={`settings-items trade ${side.value === ActiveTradeElement ? "active" : ""}`} key={key} onClick={e => {
                                    setDisplayTrades(Number(side.value))
                                    setActiveTradeElement(side.value)
                                    storage.setStorageState('showTrades', Number(side.value))
                                    setIsLoading(true)
                                }}>{side.label}</div>
                            )
                    })}
                </div>
            </>
        )
    }

    // Settings option, trade side [all, buys, sells]
    const [ActiveElement, setActiveElement] = useState(storage.loadStorageState('tradeSide') === undefined ? tradeSide : storage.loadStorageState('tradeSide'))
    const TradeSidePicker = () => {

        return (
            <>
                <div className="settings-clicker">
                    {["Show all", "Buys", "Sells"].map((side, key) => { 
                            return (
                                    <div className={`settings-items ${side} ${key === ActiveElement ? "active" : ""}`} key={key} onClick={e => {
                                        setTradeSide(Number(key))
                                        setActiveElement(key)
                                        storage.setStorageState('tradeSide', Number(key))
                                    }}>{side}</div>
                            )
                    })}
                </div>
            </>
        )
    }

    // Settings option, refresh interval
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

    // Custom label prompt when editing/adding a new custom label for an address
    const customLabelPrompt = (address) => {
        const newLabel = prompt (`[leave blank to delete] Enter a custom label for ${address}`)
        
        if(newLabel === null) {
            return
        }
            
        addCustomLabel(address, newLabel)
        forceUpdate()
    }

    // Adds a custom label to the local storage in browser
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

    // Shows the buys/sells trades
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

            const countByAddress = totalPerAddress.reduce((counter, obj) => obj.address === swap.transaction.swaps[swap.transaction.swaps.length - 1].to && obj.total > 1 ? obj.total : counter, 0) //transaction.swaps[swap.transaction.swaps.length - 1]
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
            const swapSymbol1 = swap.amount1Out === "0" ? swap.pair.token0.symbol : swap.pair.token1.symbol

            const swapDirection = `Sold ${swapSymbol0} for ${swapSymbol1}`
            const arrowDirection = swap.isSell ? <img data-tip={`${swapDirection}`} src={downArrow} alt="sell" className="arrow down"/> : swap.isBuy ? <img data-tip={`${swapDirection}`} src={upArrow} alt="buy" className="arrow up"/> : 'LP'

            // Swap.to and custom labels
            const swapAddress = swap.transaction.swaps[swap.transaction.swaps.length - 1].to
            const swapAddressShortened = customLabelAddr === null ? shortenAddress(swapAddress) : customLabelAddr

            return (
                <tr key={key} className={`_row row-${swap.swapSide}${(isHighlight ? ' big' : '')}`}>
                    <td>{arrowDirection}</td>
                    <td>{currencyFormatter.format(swap.amountUSD)}</td>
                    <td>{decimalFormatter.format(executionPrice)}</td>
                    <td>{decimalFormatter.format(baseTokenAmount)}</td>
                    <td>{decimalFormatter.format(quoteTokenAmount)}</td>
                    <td>
                        <span className="edit" onClick={() => customLabelPrompt(swapAddress)}>
                            <img src={editIcon} alt="buy" className="editicon"/>
                        </span> 
                        <code className={customLabelAddr !== null ? 'custom' : ''}><a href={`https://debank.com/profile/${swapAddress}?utm_source=chrtr_io`} target="_blank" rel="noreferrer" className="address--link">{swapAddressShortened}</a> {swapsPerAddress}</code>
                    </td>
                    <td><span data-tip={moment.unix(swap.timestamp).format('LLLL')}>{formatDistance(now, new Date(swap.timestamp * 1000))}</span> ago</td>
                    <td><a href={'https://snowtrace.io/tx/' + swap.transaction.id + '/token-transfers'}  target="_blank" rel="noreferrer">View</a></td>
                </tr>
            )     
        })
    }

    // Adds a bookmark to the localstorage of browser
    const AddBookmark = (tokenPair1, tokenPair2, tokenAddress) => {

        const savedBookmarks = JSON.parse(localStorage.getItem('bookmarks')) || []
        
        const newBookmark = {
            'address': tokenAddress,
            'pair1': tokenPair1,
            'pair2': tokenPair2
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

    // Token information including bookmark icons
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
            <><div className="table--active_header">
                <div className="wrap container-fluid">
                    <div className="row">
                        <div className="col-md-12 col-xs-12">
                            <ul className="header--small_token">
                                <li>
                                    <div className="icons-wrapper">
                                        {joeTokenList.map((token, key) => {

                                            if (token.address.toLowerCase().includes(token0.id) || token.address.toLowerCase().includes(token1.id)) {
                                                return <img key={token.name + key} alt={token.name} width="25" height="25" className="small-icon" src={token.logoURI} />
                                            } 
                                            return false
                                        })}
                                    </div>
                                </li>
                                <>
                                    <li className={`price ${Number(subgraphPrice.percentChange) < 0 ? 'sell' : 'buy'}`}>
                                        <span className="price-token">{currencyFormattervolume.format(subgraphPrice.price)}</span>
                                        <span className={`pricechange ${Number(subgraphPrice.percentChange) < 0 ? 'negative' : 'positive'}`}>{subgraphPrice.percentChange}%</span>
                                    </li>
                                    <li className={`volume ${Number(subgraphPrice.percentChange) < 0 ? 'sell' : 'buy'}`}>
                                        <span className="price-token">${formatMoney(subgraphPrice.volume)} </span>
                                        <span className={`pricechange ${Number(subgraphPrice.percentChange) < 0 ? 'negative' : 'positive'}`}> vol.</span>
                                    </li>
                                </>

                                <li style={{paddingLeft: '13px'}}>
                                    <a href="https://www.prjx.com/?type=swap" target="_blank" rel="noreferrer">
                                        <span className={`exchange-name tj`}>
                                            SWAP</span>
                                    </a>
                                </li>
                                <li>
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
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div><div className="dotted">
                    <div className="wrap container-fluid">
                        <div className="row">
                            <div className="col-md-12 col-xs-12">
                                <div className="token--information">
                                    <div className="row">
                                        <div className="col-md-6 col-xs-6">
                                            {reversedPairs.includes(queryString.parse(window.location.search).symbol)
                                            ? <h2>{token1.symbol}-{token0.symbol}</h2> 
                                            : <h2>{token0.symbol}-{token1.symbol}</h2>}
                                           
                                        </div>
                                        <div className="col-md-6 col-xs-6 end-md end-xs">
                                            {
                                                <>
                                                <div className="bookmark-wrapper">
                                                    <div className={`box-bookmark ${!displayChart ? 'green' : 'red'} --pading`}>
                                                        <span data-tip={`${!displayChart ? 'Display' : 'Remove'} the chart`} className={`animate__animated animate__fadeIn bookmark ${!displayChart ? 'add2' : 'add3'}`}
                                                            onClick={() => setChartDisplay(wasOpened => !wasOpened)}
                                                        ></span>
                                                    </div>
                                                </div>

                                                <div className="bookmark-wrapper">
                                                    <div className={`box-bookmark ${bookmarkAddress === null ? 'green' : 'red'}`}>
                                                        <span data-tip={bookmarkAddress === null ? 'Add to bookmarks' : 'Remove from bookmarks'} className={`animate__animated animate__fadeIn bookmark ${bookmarkAddress === null ? 'add' : 'remove'}`}
                                                            onClick={() => AddBookmark(token0.symbol, token1.symbol, currentAddress)}
                                                        ></span>
                                                    </div>
                                                </div>
                                                </>
                                            }
                                        </div>
                                        {showHourlyStats && tokenHourlyStats.currVol !== "0" && <div className="col-md-12 col-xs-12">
                                           <div className="hourly-stats__wrapper">
                                            <span className="hourly-stats">
                                                <img src={infoIcon} alt="information" className="information--tooltip" data-tip="Compares the previous trading hour (transactions and volume) to the current one."/>{" "} 
                                                 Hourly statistics
                                                </span>
                                                <span className="hourly-data">
                                                    TXNS {tokenHourlyStats.currTx}{" "}
                                                    <span className={`change ${tokenHourlyStats.txChange < 0 ? 'negative' : 'positive'}`}>{tokenHourlyStats.txChange}%</span>

                                                    {" "}Vol. {currencyFormattervolume.format(tokenHourlyStats.currVol)}{" "}
                                                    <span className={`change ${tokenHourlyStats.volChange < 0 ? 'negative' : 'positive'}`}>{tokenHourlyStats.volChange}%</span>
                                                </span>
                                           </div>
                                        </div>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div></>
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
                        <th>FROM <img src={infoIcon} alt="information" className="information--tooltip" data-tip="The sending party of the transaction (could be from a contract address)."/>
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

        const localStorageLabels = localStorage.getItem('customLabels')
        const customLabelsArr = JSON.parse(localStorageLabels)
        const lsCustomLabels = _.map(customLabelsArr)
    
        return (
            isBookmarksOpened ? 
               <div className="searchresults no-padding">
                <ul>
                    <div className="wrap container-fluid">
                        <div className="row">
                            <div className="col-md-6 col-xs-6">
                                <span className="bookmarked-title">
                                    <span className="title">Bookmarked</span>
                                </span>
                            </div>
                            <div className="col-md-6 col-xs-6">
                                <span className="bookmarked-title">
                                    <span className="title">Custom labels</span>
                                </span>
                            </div>
                            <div className="col-md-6 col-xs-6 border-right">
                                { lsBookmarks.map((bookmark, key) => ( 
                                    <li key={key}>
                                        <a href={'?symbol=' + bookmark.address}> 
                                            <span className="token-name">
                                                {bookmark.pair1.toUpperCase()}/{bookmark.pair2.toUpperCase()}{" "}
                                               
                                            </span>
                                            <span className="token-address">
                                                {bookmark.address}
                                            </span>
                                        </a>
                                    </li>
                                ))}
                                {
                                    storage.loadStorageState('bookmarks') === undefined || (storage.loadStorageState('bookmarks')).length === 0 ? 
                                        <li>
                                            <span className="token-address not-found bookmarks">
                                                You have no bookmarked trading pairs.
                                            </span>
                                        </li>
                                    : ''
                                }
                            </div>
                            <div className="col-md-6 col-xs-6">
                                { lsCustomLabels.map((label, key) => ( 
                                    <li key={key}>
                                        <span className="right__exchange edit" onClick={() => customLabelPrompt(label.address)}>
                                            <img src={editIcon} alt="buy" className="editicon"/>
                                        </span> 
                                        <a href={`https://debank.com/profile/${label.address}?utm_source=chrtr_io`} target="_blank" rel="noreferrer">
                                            <span className="token-name">
                                                {label.customlabel.toUpperCase()}{" "}
                                            </span>
                                            <span className="token-address">
                                                {label.address}
                                            </span>
                                        </a>
                                    </li>
                                ))}
                                {
                                    storage.loadStorageState('customLabels') === undefined || (storage.loadStorageState('customLabels')).length === 0 ? 
                                        <li>
                                            <span className="token-address not-found bookmarks">
                                                You have no highlighted addresses.
                                            </span>
                                        </li>
                                    : ''
                                }
                            </div>
                        </div>
                    </div>
                </ul>
            </div> : ''
        )
    }

    // on first load redirects to homepage (defaults to ETH/USDC)
    const ErrorState = () => {
        return appError.code === 1 ? window.location.href = '/' :  <p>Could not fetch data, refresh the website...</p>
    }

    // Total buys/sells on selected pair in selected timeframe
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
        { appError.status === true ? <><header>
                <div className="wrap container-fluid">
                    <div className="row around-md middle-md">
                        <div className="col-md-2 col-xs-2">
                            <h1>
                                CHRTR
                                <span className="alpha">Alpha</span>
                            </h1>
                        </div>
                        
                        <div className="col-md col-xs col-end">
                            <div className="wrapper--settings">
                                <div className="settings">
                                    
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>
            <div className="searchresults no-padding">
                <div className="wrap container-fluid">
                    <div className="row">
                        <div className="col-md-12 col-xs-12">
                            <span className="bookmarked-title">
                                <ErrorState />
                            </span>
                        </div>
                    </div>
                </div>
            </div> 
            </> :
            <>  
                <header>
                    <div className="wrap container-fluid">
                        <div className="row around-md middle-md">
                            <div className="col-md-2 col-xs-12">
                                <h1>
                                    <a href="/">
                                        CHRTR
                                    </a>
                                    <span className="alpha">
                                        {getChain() === 'hyperevm' ? 'HyperEVM' : 'Ethereum'}
                                    </span>
                                </h1>
                            </div>
                            <Searchbar chain={getChain()} fallbackList={tokenList}/> 
                            <div className="col-md col-xs col-end end-xs">
                               <div className="wrapper--settings">
                                    <div className="settings"> 
                                        <span className="piggy" onClick={() => handleDonation()}></span>
                                        <span className={`bookmarked ${!isBookmarksOpened ? 'animate__animated animate__fadeIn' : 'close animate__animated animate__fadeIn'}`} onClick={() => setBookmarksIsOpened(wasOpened => !wasOpened)}></span>
                                        <img src={settingsIcon} alt="buy" className="settings-icon" onClick={() => handleChange()}/>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </header>
                <BookmarksBlock />
                <TradeInformation />
                <TokenInformation />
                {/* {Closed the chart when settings or donation modal is open because theres a weird Z-index issue on the chart so this is a quick hack to fix that. } */}
                {(isMenuOpened || donationModal) ? '' : displayChart ? <Chart /> : ''}
                {/* Table with side/totalusd/price/amount/total/from/time/tx */}
                <DataParser />
                {
                    isMenuOpened ? (
                        <div className="animate__animated animate__fadeIn animate__faster">
                        <div aria-hidden="true" className="fadeout"></div>
                        <div className="settingsmenu" ref={node}>
                            <img src={closeIcon} alt="buy" className="settings-icon close-modal" onClick={() => setMenuIsOpened(false)}/>
                            <h2 className="settings-h2">settings</h2>
                            <span className="setting--text">Trade side</span>
                            <TradeSidePicker/>

                            <span className="setting--text">Maximum trades to show</span>
                            <TradeSelectPicker />

                            <span className="setting--text">Only show trades above ($)</span>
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

                            <span className="setting--text">Only highlight trades above ($)</span>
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
                                    localStorage.clear()
                                    forceUpdate()
                                }}
                                >
                                    Reset all website defaults
                                </small>
                                <small className="realsmall">Refresh (F5) the website after</small>
                            </>
                            )}
                            </div>
                        </div>
                    ) : null
                    }
                
                {/* { Donation stuff icon on L844} */}
                {
                    donationModal ? (
                        <div className="animate__animated animate__fadeIn animate__faster">
                        <div aria-hidden="true" className="fadeout"></div>
                            <div className="donation-modal" ref={donate}>
                                <img src={closeIconDonate} alt="buy" className="settings-icon close-modal donate" onClick={() => setDonationModal(false)}/>
                                <div className="donation-modal__header">
                                    <div className="donation-modal__content">
                                        <h3>chrtr is and stays free! 🎉</h3>
                                    </div>
                                </div>
                                <div className="donation-modal__content">
                                    <p>
                                        First of all thanks for using chrtr.io, I appreciate the support! The goal was to build a small tool for myself in order to track the order flow on Avalanche but become slightly bigger.
                                    </p>
                                    <hr className="line donate" />
                                    <p>
                                        I'll continue to add new features to the website in the near future. No stupid pay-to-unlock options, FREE!
                                    </p>
                                </div>
                                
                                <div className="donation-modal__content">
                                    <h4>Donate for the server &amp; development!</h4>
                                </div>
                                <div className="donation-modal__content last">
                                    <p>
                                        Your support is more than welcome to keep the show running! <br />
                                        <b>Avalanche</b> 
                                        <span className="donate-box">
                                            <CopyToClipboard
                                                text={"0x06ba530ea1A64Ee94ddD6ebb1917D4f6d1724a34"}
                                                onCopy={() => setCopied("0x06ba530ea1A64Ee94ddD6ebb1917D4f6d1724a34")}
                                            >
                                                <span className="donation-information">
                                                0x06ba530ea1A64Ee94ddD6ebb1917D4f6d1724a34
                                                    <img className="copy-icon" alt="copy to clipboard" src={copied === "0x06ba530ea1A64Ee94ddD6ebb1917D4f6d1724a34" ? clipboardCheckIcon : clipboardIcon} />
                                                </span>
                                            </CopyToClipboard>
                                        </span>
                                    </p>
                                </div>

                                <div className="donation-modal__content footer">
                                 <p>Thank you!</p>
                                </div>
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
