import { createChart, CrosshairMode, PriceScaleMode } from "lightweight-charts"
import { useEffect, useRef, useState } from "react"
import TimeFrame from "./TimeFrame"
import queryString from 'query-string'
import tokenList from "../utils/static/tokenlist"

const LIMIT = 1000
const Chart = () => {
  const chartContainerRef = useRef()
  const chart = useRef()
  const resizeObserver = useRef()

  const [chartData, setChartData] = useState()
  const [candleChart, setCandleChart] = useState()
  const [period, setPeriod] = useState(900)
  const [loading, setLoading] = useState(false)
  const [tokens, setTokens] = useState([
    "0",
    "0",
  ])

  const [pairFound, setPairFound] = useState(false)

  useEffect(() => {

    const parsed = queryString.parse(window.location.search)
    const findPair = tokenList.find( ({ address }) => address === parsed.symbol )
    if(findPair === undefined || findPair.pair === undefined) {
        setPairFound(false)
        return 
    }

    console.log(findPair.pair[0])
    setTokens([findPair.pair[0], findPair.pair[1]])
    setPairFound(true)
  
    if (!chart.current) {
        chart.current = createChart(chartContainerRef.current, {
        width: 600,
        height: 400,
        localization: {
            locale: 'en-US',
            priceFormatter: price => parseFloat(price).toFixed(8)
        },
        watermark: {
            color: 'rgba(255, 255, 255, 0.1)',
            visible: true,
            text: `${findPair.pair !== undefined && findPair.name.toUpperCase() + " -"} CHRTR.IO`,
            fontSize: 60,
            horzAlign: 'center',
            vertAlign: 'center',
        },
        layout: {
            backgroundColor: "#111111",
            textColor: "rgba(255,255,255,0.9)",
        },
        grid: {
            vertLines: {
            color: "#252525",
            },
            horzLines: {
                color: "#252525",
            },
        },
        crosshair: {
            mode: CrosshairMode.Normal,
        },
        priceScale: {
            borderColor: "#252525",
            mode: PriceScaleMode.Normal,
            drawTicks: true,
            autoScale: true
        },
        timeScale: {
            borderColor: "#252525",
            timeVisible: true,
            secondsVisible: false,
            rightOffset: 2,
            barSpacing: 3,
            rightBarStaysOnScroll: true,
        }
        })
    }

    const candleSeries = chart.current.addCandlestickSeries({
        upColor: "#00aa40",
        downColor: "#e8093a",
        borderDownColor: "#e8093a",
        borderUpColor: "#00aa40",
        wickDownColor: "#e8093a",
        wickUpColor: "#00aa40",
    })
    setCandleChart(candleSeries)
  }, [])

  useEffect(() => {
    const updateData = async () => {
      const query = (skip) => `{
        candles(first: ${LIMIT}, skip: ${skip}, orderBy: time, orderDirection: desc, where: {
          token0: "${tokens[0]}",
          token1: "${tokens[1]}",
          period: ${period}
        }) {
          time
          open
          low
          high
          close
        }
      }`

      const API =
        "https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles"

      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query(0),
        }),
      })

      try {
        const res = await response.json()
        let result = res.data.candles.sort((a, b) => a.time - b.time) // comment this if asc
        if(res.errors && res.errors.length > 0) {
            console.log("There is probably no chart ... ")
            setLoading(false)
            return 
        }
        let isTokenPerAvax = false
        if (tokens[0] === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
          isTokenPerAvax = false
        } else {
          isTokenPerAvax = true
        }
        if (isTokenPerAvax) {
          result = result.map(({ open, close, high, low, time }) => ({
            open: 1 / parseFloat(open),
            close: 1 / parseFloat(close),
            high: 1 / parseFloat(high),
            low: 1 / parseFloat(low),
            time,
          }))
        }

        if (!chartData || chartData !== result) {
          setChartData(result)
          setLoading(false)
        }
      } catch (error) {
        console.log(error)
      }
    }
    
    if(pairFound) {
        const interval = setInterval(() => {
            console.log("Interval called")
          updateData()
        }, 10000)
        return () => clearInterval(interval)    
    }
  }, [chartData, period, tokens])

  useEffect(() => {
    const fetchQuery = async () => {
      const query = (skip) => `{
        candles(first: ${LIMIT}, skip: ${skip}, orderBy: time, orderDirection: desc, where: {
            token0: "${tokens[0]}",
            token1: "${tokens[1]}",
            period: ${period}
        }) {
          time
          open
          low
          high
          close
        }
      }`

      const API =
        "https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles"

      setLoading(true)
      setChartData()
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query(0),
        }),
      })

      try {
        const res = await response.json()
        if(res.errors && res.errors.length > 0) {
            console.log("[0] No chart. Want a chart? Contact @virtualquery on Twitter. :)")
            return setLoading(false)
        }
        let result = res.data.candles.sort((a, b) => a.time - b.time)

        let isTokenPerAvax = false

        if (tokens[0] === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
          isTokenPerAvax = false
        } else {
          isTokenPerAvax = true
        }

        if (isTokenPerAvax) {
          result = result.map(({ open, close, high, low, time }) => ({
            open: 1 / parseFloat(open),
            close: 1 / parseFloat(close),
            high: 1 / parseFloat(high),
            low: 1 / parseFloat(low),
            time
          }))
        }

        setChartData(result)
      } catch (error) {
        console.log(error)
      }
      setLoading(false)
    }

    let controller = new AbortController()
    fetchQuery()
    return () => controller?.abort()
  }, [period, tokens])

  useEffect(() => {
    if (chartData && candleChart) {
        console.log("updating chart")
        candleChart.setData(chartData)
    }
  }, [chartData])

  // Resize chart on container resizes.
  useEffect(() => {
    resizeObserver.current = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect
      chart.current?.applyOptions({ width, height })
      setTimeout(() => {
        chart.current?.timeScale().fitContent()
      }, 0)
    })

    resizeObserver.current.observe(chartContainerRef.current)

    return () => resizeObserver.current.disconnect()
  }, [])

  return (
    <>
      {pairFound && (<TimeFrame setPeriod={setPeriod} />)}
      {/* <TimeFrame setPeriod={setPeriod} /> */}
      {pairFound && loading && (
       <div className="loading-chart">
        <p>Loading the chart ...</p>
     </div>
      )}
      <div
        ref={chartContainerRef}
        className={`${loading ? " hidden " : " block "}`}
      />
    </>
  )
}

export default Chart
