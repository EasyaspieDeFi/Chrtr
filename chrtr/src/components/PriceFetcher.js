import React, { useState, useEffect, useRef, useCallback } from "react"
// Images
import downArrow from '../assets/images/down.svg'
import upArrow from '../assets/images/up.svg'
import settingsIcon from '../assets/images/settings_white_24dp.svg'
import closeIcon from '../assets/images/close_white_24dp.svg'
import closeIconDonate from '../assets/images/close_white_24dpdonata.svg'
import editIcon from '../assets/images/edit_white_18dp.svg'
import infoIcon from '../assets/images/info_black_18dp.svg'
import clipboardIcon from '../assets/images/content_paste_white_18dp.svg'
import clipboardCheckIcon from '../assets/images/assignment_turned_in_white_18dp.svg'
import joeIcon from '../assets/images/joelogo.png'
import Searchbar from './Search/Search'
//import tokenList from "../utils/static/tokenlist"
import reversedPairs from "../utils/static/reversedPairs"

// Vendors
import moment from 'moment'
import queryString from 'query-string'
import _ from 'lodash'
import 'animate.css'
import ReactTooltip from 'react-tooltip'
import BigNumber from 'bignumber.js'
import { formatDistance } from 'date-fns'
import CopyToClipboard from "react-copy-to-clipboard"

// Utils 
import { formatMoney } from "../utils/helpers/formatmoney"
import joeTokenList from "../utils/static/joe.tokenlist"
import { FillerLoadingData, FillerHeader } from "./Preload"
import * as storage from '../utils/helpers/localstorage'
import getMarketPairData from "../utils/controllers/marketPair"
import getTokenInfo from "../utils/controllers/tokenInfo"

import { shortenAddress, decimalFormatter, currencyFormatter, currencyFormattervolume }  from '../utils/helpers/helpers'

import Chart from "./TradingView/Chart"

export const PriceFetcher = () => {

    const [items, setData] = useState()
    const [isLoading, setIsLoading] = useState(true)
    const [minUSDSize, setMinUSDSize] = useState(0)
    const [highlightOrderSize, setHighlightOrderSize] = useState(100000)
    const [displayTrades, setDisplayTrades] = useState(50) // init load 50 to reduce load
    const [tradeSide, setTradeSide] = useState(0)
    const [isMenuOpened, setMenuIsOpened] = useState(false)
    const [isBookmarksOpened, setBookmarksIsOpened] = useState(false)
    const [refreshInterval, setRefreshInterval] = useState(30)
    const [coinGeckoPrice, setCoinGeckoPrice] = useState({ price: 0, priceChange: 0})
    const [subgraphPrice, setSubgraphPrice] = useState({ price: 0, volume: 0, percentChange: 0})
    const [, forceUpdate] = React.useReducer(x => x + 1, 0)
    const [appError, setAppError] = useState({ status: false, message: "", code: ""})
    const [token0, setToken0] = useState({ id: "", name: "", symbol: "" })
    const [token1, setToken1] = useState({ id: "", name: "", symbol: "" })
    const [exchange, setExchange] = useState()
    const [currentAddress, setCurrentAddress] = useState()
    const [copied, setCopied] = useState()
    const [displayChart, setChartDisplay] = useState(true)

    const displayList = [{ value: 10, label: 10 }, { value: 25, label: 25 }, { value: 50, label: 50 }, { value: 100, label: 100 }, { value: 250, label: 250 }, { value: 500, label: 500 }, { value: 750, label: 750 }, { value: 1000, label: 1000 }]
    const refreshList = [{ value: 10, label: 10 }, { value: 30, label: 30 }, { value: 60, label: 60 }, { value: 120, label: 120 }, { value: 180, label: 180 }]

    const node = useRef()
    const donate = useRef()
    
    const [tokenList, setTokenList] = useState([])
    const fetchSearchTokenList = useCallback(
        async () => {
            const API = "https://chrtr.io/tokenlist.json"
            const response = await fetch(API)
            const res = await response.json()

            setTokenList(res.tokens)
        
        }, [])

    //getTokenList
    useEffect(() => {
        let controller = new AbortController()
        fetchSearchTokenList("once")
        return () => controller?.abort()
    }, [fetchSearchTokenList])


    const [donationModal, setDonationModal] = useState(false)
    const handleClickOutside = e => {
        // clicked in target
        if (node.current.contains(e.target)) {
          return
        }
        // outside click
        setMenuIsOpened(false)
      }

      const handleClickOutsideDonation = e => {
        // clicked in target
        if (donate.current.contains(e.target)) {
          return
        }
        // outside click
        setDonationModal(false)
      }
    
      const handleChange = () => {
        setMenuIsOpened(true)
      }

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

      // donate?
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

    const fetchTrades = useCallback(
        async () => {
           console.log("fetchTrades")

           const parsed = queryString.parse(window.location.search)
           if(!parsed.symbol || !/0x[a-fA-F0-9]{40}/.test(parsed.symbol) || Object.keys(parsed).length === 0) {
               try {
                   throw new Error('Invalid pair identifier: must be of format Ethereum Token Address')
               } catch (err) {
                   return setAppError({ status: true, message: err.toString(), code: Object.keys(parsed).length === 0 ? 1 : 0 })
               }
           } 
   
           let tradeStorage = storage.loadStorageState('showTrades') === undefined ? displayTrades : storage.loadStorageState('showTrades')
   
           setCurrentAddress(parsed.symbol)

           const marketData = getMarketPairData(parsed.symbol, tradeStorage)
           marketData.then(res => {
               if (res.length === 0) {
                   return Promise.reject(new Error("API returned (0) callbacks."))
               }

               setData(res.data)
               console.log("called")

               return res
           }).then(res => {
               setExchange(res.data.exchange === undefined ? "trader joe" : res.data.exchange) 

               let getToken0Info = res.data.swaps[0].pair.token0
               let getToken1Info = res.data.swaps[1].pair.token1
       
               setToken0({ id: getToken0Info.id, name: getToken0Info.name, symbol: getToken0Info.symbol })
               setToken1({ id: getToken1Info.id, name: getToken1Info.name, symbol: getToken1Info.symbol })
               console.log("called1")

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
                           setCoinGeckoPrice( { 
                               price: res.market_data.current_price.usd, 
                               priceChange: res.market_data.price_change_percentage_24h 
                           })
                       })
                   } catch (error) {
                       console.log("Could not fetch price")
                   }
               }
       
               getCoinGeckoPricing()

           // Move
           async function getSubGraphPrice() {         
               try {
                   // wavax, usdc
                   let excludeAddresses = ["0x130966628846bfd36ff31a822705796e8cb8c18d", "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664", "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"]
                   let tokenContractAddress = res.data.swaps[0].pair.token0.id
                   
                   let getPairPrice = excludeAddresses.includes(tokenContractAddress.toLowerCase()) ? res.data.swaps[0].pair.token1.id : res.data.swaps[0].pair.token0.id

                   const tokenInformation = getTokenInfo(getPairPrice)
                   tokenInformation.then(res => {
                       if (res.length === 0) {
                           return Promise.reject(new Error("API returned (0) callbacks."))
                       }
                       
                       setSubgraphPrice({
                           price: res.data.token.dayData[0].priceUSD,
                           volume: res.data.token.dayData[0].volumeUSD,
                           percentChange: res.data.token.dayData[1] === undefined ? 0 : (((res.data.token.dayData[0].priceUSD - res.data.token.dayData[1].priceUSD) / res.data.token.dayData[1].priceUSD) * 100).toFixed(2)
                       })  
                       
                       // title
                       document.title = `$${decimalFormatter.format(res.data.token.dayData[0].priceUSD)} ${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.io - Track the order flow on Avalanche`
                   })

               } catch (error) {
                   document.title = `${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.io - Track the order flow on Avalanche`
                   console.log("Could not fetch price")
               }
           }

           getSubGraphPrice()

           // all finished loading
           setIsLoading(false)
           console.log("called 3")
           }).catch((err) => {
               //console.log(err)
               // Instead of error we should re-try
               console.error("retry to fetch")
               //getMarketPair()
               //setAppError({ status: true, message: err.toString() })
           })
   
        
        }, [])

    useEffect(() => {
        let controller = new AbortController()
        fetchTrades("once")
        console.log("Calleddd")
        return () => controller?.abort()
    }, [displayTrades, minUSDSize, refreshInterval, fetchTrades])

    // UPDATE DATA EVERY [refreshStorage]S
    useEffect(() => {
        let refreshStorage = storage.loadStorageState('refreshInterval') === undefined ? refreshInterval : storage.loadStorageState('refreshInterval')
        const interval = setInterval(() => {
            fetchTrades("update")
        }, refreshStorage * 1000)
        return () => clearInterval(interval)
    }, [displayTrades, minUSDSize, refreshInterval, fetchTrades])

    // useEffect(() => {

    //     const parsed = queryString.parse(window.location.search)
    //     if(!parsed.symbol || !/0x[a-fA-F0-9]{40}/.test(parsed.symbol) || Object.keys(parsed).length === 0) {
    //         try {
    //             throw new Error('Invalid pair identifier: must be of format Ethereum Token Address')
    //         } catch (err) {
    //             return setAppError({ status: true, message: err.toString(), code: Object.keys(parsed).length === 0 ? 1 : 0 })
    //         }
    //     } 

    //     let tradeStorage = storage.loadStorageState('showTrades') === undefined ? displayTrades : storage.loadStorageState('showTrades')
    //     let refreshStorage = storage.loadStorageState('refreshInterval') === undefined ? refreshInterval : storage.loadStorageState('refreshInterval')

    //     setCurrentAddress(parsed.symbol)

    //     function getMarketPair() {

    //         const marketData = getMarketPairData(parsed.symbol, tradeStorage)
    //         marketData.then(res => {
    //             if (res.length === 0) {
    //                 return Promise.reject(new Error("API returned (0) callbacks."))
    //             }

    //             setData(res.data)
    //             console.log("called")

    //             return res
    //         }).then(res => {
    //             setExchange(res.data.exchange === undefined ? "trader joe" : res.data.exchange) 

    //             let getToken0Info = res.data.swaps[0].pair.token0
    //             let getToken1Info = res.data.swaps[1].pair.token1
        
    //             setToken0({ id: getToken0Info.id, name: getToken0Info.name, symbol: getToken0Info.symbol })
    //             setToken1({ id: getToken1Info.id, name: getToken1Info.name, symbol: getToken1Info.symbol })
    //             console.log("called1")

    //             // Move
    //             async function getCoinGeckoPricing() {         
    //                 try {
    //                     let wavaxAddress = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"
    //                     let tokenContractAddress = res.data.swaps[0].pair.token0.id

    //                     // exclude wavax price fetch since it's most of the time the first pair.
    //                     let getPairPrice = tokenContractAddress.toLowerCase() === wavaxAddress.toLowerCase() ? res.data.swaps[0].pair.token1.id : res.data.swaps[0].pair.token0.id

    //                     const url = `https://api.coingecko.com/api/v3/coins/avalanche/contract/${getPairPrice}`
    //                     const response = await fetch(url)
            
    //                     await response.json().then((res) => {
    //                         setCoinGeckoPrice( { 
    //                             price: res.market_data.current_price.usd, 
    //                             priceChange: res.market_data.price_change_percentage_24h 
    //                         })
    //                     })
    //                 } catch (error) {
    //                     console.log("Could not fetch price")
    //                 }
    //             }
        
    //             getCoinGeckoPricing()

    //         // Move
    //         async function getSubGraphPrice() {         
    //             try {
    //                 // wavax, usdc
    //                 let excludeAddresses = ["0x130966628846bfd36ff31a822705796e8cb8c18d", "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664", "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"]
    //                 let tokenContractAddress = res.data.swaps[0].pair.token0.id
                    
    //                 let getPairPrice = excludeAddresses.includes(tokenContractAddress.toLowerCase()) ? res.data.swaps[0].pair.token1.id : res.data.swaps[0].pair.token0.id

    //                 const tokenInformation = getTokenInfo(getPairPrice)
    //                 tokenInformation.then(res => {
    //                     if (res.length === 0) {
    //                         return Promise.reject(new Error("API returned (0) callbacks."))
    //                     }
                        
    //                     setSubgraphPrice({
    //                         price: res.data.token.dayData[0].priceUSD,
    //                         volume: res.data.token.dayData[0].volumeUSD,
    //                         percentChange: res.data.token.dayData[1] === undefined ? 0 : (((res.data.token.dayData[0].priceUSD - res.data.token.dayData[1].priceUSD) / res.data.token.dayData[1].priceUSD) * 100).toFixed(2)
    //                     })  
                        
    //                     // title
    //                     document.title = `$${decimalFormatter.format(res.data.token.dayData[0].priceUSD)} ${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.io - Track the order flow on Avalanche`
    //                 })

    //             } catch (error) {
    //                 document.title = `${getToken0Info.symbol}/${getToken1Info.symbol} | CHRTR.io - Track the order flow on Avalanche`
    //                 console.log("Could not fetch price")
    //             }
    //         }

    //         getSubGraphPrice()

    //         // all finished loading
    //         setIsLoading(false)
    //         console.log("called 3")
    //         }).catch((err) => {
    //             //console.log(err)
    //             // Instead of error we should re-try
    //             console.error("retry to fetch")
    //             getMarketPair()
    //             //setAppError({ status: true, message: err.toString() })
    //         })
    //     }

    //     getMarketPair()

    //     // interval, fetch new data
    //     const interval = setInterval(() => {
    //         getMarketPair()
    //     }, refreshStorage * 1000)
          
    //     return () => clearInterval(interval)

    // }, [displayTrades, minUSDSize, refreshInterval])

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
        const newLabel = prompt (`[leave blank to delete] Enter a custom label for ${address}`)
        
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

            const countByAddress = totalPerAddress.reduce((counter, obj) => obj.address === swap.to && obj.total > 1 ? obj.total : counter, 0) //transaction.swaps[swap.transaction.swaps.length - 1]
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
            //console.log(swap.transaction.swaps[swap.transaction.swaps.length - 1].sender)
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
            <><div className="table--active_header">
                <div className="wrap container-fluid">
                    <div className="row">
                        <div className="col-md-12 col-xs-12">
                            <ul className="header--small_token">
                                <li>
                                    <div className="icons-wrapper">
                                        {joeTokenList.tokens.map((token, key) => {
                                            if (token.address.toLowerCase().includes(token0.id) || token.address.toLowerCase().includes(token1.id)) {
                                                return <img key={token.name + key} alt={token.name} width="25" height="25" className="small-icon" src={token.logoURI} />
                                            } 
                                            return false
                                        })}
                                    </div>
                                </li>
                                {exchange === "trader joe" ? (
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
                                ) : (
                                    <li className={`price ${Number(coinGeckoPrice.priceChange) < 0 ? 'sell' : 'buy'}`}>
                                        <span className="price-token">${formatMoney(coinGeckoPrice.price)}</span>
                                        <span className={`pricechange ${Number(coinGeckoPrice.priceChange) < 0 ? 'negative' : 'positive'}`}>{(coinGeckoPrice.priceChange).toFixed(2)}%</span>
                                    </li>
                                )}

                                <li style={{paddingLeft: '13px'}}>
                                    {exchange === "trader joe" ? (                                        
                                        <a href={`https://traderjoexyz.com/#/trade?outputCurrency=${reversedPairs.includes(token0.id) ? token0.id : token1.id}`} target="_blank" rel="noreferrer">
                                            <span className={`exchange-name ${exchange === "trader joe" ? 'tj' : 'png'}`}>
                                                swap on <img className="joelogo" alt="JOE logo" src={joeIcon}></img></span>
                                        </a>
                                    ) : (
                                        <span className={`exchange-name ${exchange === "trader joe" ? 'tj' : 'png'}`}>{exchange}</span>
                                    )}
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
                                                {/* animate__animated animate__bounce animate__delay-1s animate__repeat-2  */}
                                                    <div className={`box-bookmark ${!displayChart ? 'green' : 'red'} --pading`}>
                                                        <span data-tip={`${!displayChart ? 'Display' : 'Remove'} the chart`} className={`animate__animated animate__fadeIn bookmark ${!displayChart ? 'add2' : 'add3'}`}
                                                            onClick={() => setChartDisplay(wasOpened => !wasOpened)}
                                                        ></span>
                                                    </div>
                                                </div>

                                                <div className="bookmark-wrapper">
                                                    <div className={`box-bookmark ${bookmarkAddress === null ? 'green' : 'red'}`}>
                                                        <span data-tip={bookmarkAddress === null ? 'Add to bookmarks' : 'Remove from bookmarks'} className={`animate__animated animate__fadeIn bookmark ${bookmarkAddress === null ? 'add' : 'remove'}`}
                                                            onClick={() => AddBookmark(token0.symbol, token1.symbol, currentAddress, exchange)}
                                                        ></span>
                                                    </div>
                                                </div>
                                                </>
                                            }
                                        </div>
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
                                            <span className={`right__exchange token-exchange ${bookmark.exchange === "pangolin".toLowerCase() ? 'png' : 'tj'}`}>
                                                {bookmark.exchange}{" "}
                                            </span>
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

    const ErrorState = () => {
        return appError.code === 1 ? window.location.href = '?symbol=0x454e67025631c065d3cfad6d71e6892f74487a15' :  <p>Could not fetch data, refresh the website ... If this error persists please contact <a href="https://twitter.com/VirtualQuery" target="_blank" rel="noreferrer">@VirtualQuery on Twitter</a> </p>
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
                                    <a href="https://chrtr.io/?symbol=0x454e67025631c065d3cfad6d71e6892f74487a15">
                                        CHRTR
                                    </a>
                                    <span className="alpha">
                                        Avalanche
                                    </span>
                                </h1>
                            </div>
                            <Searchbar searchList={tokenList}/> 
                            <div className="col-md col-xs col-end">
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
                {(isMenuOpened || donationModal) ? '' : displayChart ? <Chart /> : ''}
               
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
                                    //setDisplayTrades(100)
                                    forceUpdate()
                                }}
                                >
                                    Reset all website defaults
                                </small>
                                <small className="realsmall">Refresh (F5) the website after</small>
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
                                    <h4>Donate</h4>
                                </div>
                                <div className="donation-modal__content last">
                                    <p>
                                        Your support is more than welcome. <br />
                                        <b>Avalanche</b> 
                                        <span className="donate-box">
                                            <CopyToClipboard
                                                text={"0xB0CA7E65C1b8BA19430C1a1f5a053312b96D5e00"}
                                                onCopy={() => setCopied("0xB0CA7E65C1b8BA19430C1a1f5a053312b96D5e00")}
                                            >
                                                <span className="donation-information">
                                                0xB0CA7E65C1b8BA19430C1a1f5a053312b96D5e00
                                                    <img className="copy-icon" alt="copy to clipboard" src={copied === "0xB0CA7E65C1b8BA19430C1a1f5a053312b96D5e00" ? clipboardCheckIcon : clipboardIcon} />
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