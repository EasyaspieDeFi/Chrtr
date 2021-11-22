import { createChart, CrosshairMode, PriceScaleMode } from "lightweight-charts"
import { useCallback, useEffect, useRef, useState } from "react"
import TimeFrame from "./TimeFrame"
import queryString from 'query-string'
//import tokenList from "../../utils/static/tokenlist" // pretty much double, need to fix and fetch from tokenlist.json
import { publicRequest } from "../../requests"
import axios from 'axios'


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
  const [legendInfo, setLegendInfo] = useState("")

  const [joeTokenList, setJoeTokenList] = useState([])
  const fetchJoeTokenList = useCallback(
      async () => {
          const response = await axios.get("https://chrtr.io/tokenlist.json")
          const resp = await response.data
          console.log(resp)
          setJoeTokenList(resp.tokens)
      }, [])

  //fetchJoeTokenList
  useEffect(() => {
      let controller = new AbortController()
      console.log("Fecthing tokens ....")
      fetchJoeTokenList("once")
      return () => controller?.abort()
  }, [fetchJoeTokenList])

    const fetchData = useCallback(
        async (type) => {
        if (type === "once") {
            setLoading(true)
        }

        // make sure to never call 0
        if(tokens[0] === "0" || tokens[1] === 0) {
            return
        }

        const response = await publicRequest.get(
            `/candles?token0=${tokens[0]}&token1=${
            tokens[1]
            }&duration=${period}&first=${LIMIT}&skip=${0}`
        )
        setChartData(response.data)
            if (type === "once") {
                setLoading(false)
            }
        },
        [tokens, period]
  )

     // CREATE CHART
     useEffect(() => {
         if(joeTokenList.length === 0) {
             return
         }
        const parsed = queryString.parse(window.location.search)
        const findPair = joeTokenList && joeTokenList.find( ({ address }) => address === parsed.symbol )
        console.log(joeTokenList && joeTokenList)
        if(findPair === undefined) {
            setPairFound(false)
            return 
        }

        if(findPair.pair === undefined) {
            return setPairFound(false)
        }
    
        setTokens([findPair.pair[0], findPair.pair[1]])
        setPairFound(true)
      
        if (!chart.current) {
            chart.current = createChart(chartContainerRef.current, {
            width: 600,
            height: 400,
            localization: {
                locale: 'en-US',
                priceFormatter: price => `${parsed.symbol === "0x425c45adfb53861e5db8f17d9b072ab60d4404d8" ? Number(price).toFixed(2) : Number(price).toFixed(8)}`
            },
            watermark: {
                color: 'rgba(255, 255, 255, 0.1)',
                visible: true,
                text: `${findPair.pair !== undefined && findPair.name.toUpperCase() + ""} CHRTR.IO`,
                fontSize: 30,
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
            },
            priceFormat: {
                type: "price",
                precision: 6,
                minMove: 0.000001,
              },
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

        function handleCrosshairMoved(param) {
            if (!param.point) {
                //chart.current.unsubscribeCrosshairMove(handleCrosshairMoved)
                setLegendInfo("")
                return
            }

            if (param.time) {
                const price = param.seriesPrices.get(candleSeries)
    
                if (price) {
                    //OHLC
                    const fixed = 5
                    setLegendInfo(`O: ${Number(price.open).toFixed(fixed)} H: ${Number(price.high).toFixed(fixed)} L: ${Number(price.low).toFixed(fixed)} C: ${Number(price.close).toFixed(fixed)}`)
                }
            }
        }
        
        chart.current.subscribeCrosshairMove(handleCrosshairMoved)

        return () => {
            chart.current.unsubscribeCrosshairMove(handleCrosshairMoved)
          }
    }, [joeTokenList])

  // UPDATE DATA EVERY 30 S
  useEffect(() => {
    const parsed = queryString.parse(window.location.search)
    const findPair = joeTokenList && joeTokenList.find( ({ address }) => address === parsed.symbol )
    if(findPair === undefined) {
        return 
    }

    if(findPair.pair === undefined) {
        return setPairFound(false)
    }

    const interval = setInterval(() => {
        fetchData("update")
    }, 30000)

    return () => clearInterval(interval)
  }, [chartData, period, tokens, fetchData])

  // FETCH DATA ONCE
  useEffect(() => {
    const parsed = queryString.parse(window.location.search)
    const findPair = joeTokenList && joeTokenList.find( ({ address }) => address === parsed.symbol )
    if(findPair === undefined) {
        return 
    }

    if(findPair.pair === undefined) {
        return setPairFound(false)
    }

    let controller = new AbortController()
    fetchData("once")
    return () => controller?.abort()
  }, [period, tokens, fetchData])

  // UPDATE CHART DATA
  useEffect(() => {
    if (chartData && candleChart) {
      candleChart.setData(chartData)
    }
  }, [chartData, candleChart, joeTokenList])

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
      {pairFound && (<div className="legend"><TimeFrame setPeriod={setPeriod} /><div id="ohlc">{legendInfo}</div></div>)}
     {!pairFound ? <span className="no-chart">There is currently no chart available for this pair. Message @chrtrio to look into it.</span> : ''}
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
