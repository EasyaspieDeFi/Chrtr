import React, { useState, useRef, useEffect } from 'react'
import { createChart, CrosshairMode, PriceScaleMode } from 'lightweight-charts'
import getCandlestickData from "../../utils/chartFetch"

const TradeView = ({ coin0, coin1 }) => {
    const token0 = "0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd"
    const token1 = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"

    // const token0 = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7" // wrapped avax
    // const token1 = "0xb54f16fb19478766a268f172c9480f8da1a7c9c3"

    const [chartData, setChartData] = useState()
    const [chartLoaded, setChartLoaded] = useState(false)
    const candleSeriesRef = useRef()
    const containerRef = useRef()

    const isAvaxFirstPair = token0 === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7"

    useEffect(() => {

        if (!chartLoaded) {
            console.log("Returned")
            return
        }

        console.log(isAvaxFirstPair)

        console.log("called this")
        getCandlestickData(coin0, coin1).then(res => {
            console.log(res)
            return setChartData(res)
        }).catch((err) => {
          console.log(err)
        })

    }, [chartLoaded])

    useEffect(() => {
        if (candleSeriesRef.current) {
          candleSeriesRef.current.setData(chartData)
        }
    }, [chartData])

    useEffect(() => {
        const chart = createChart(containerRef.current, 
            {   width: document.body.offsetWidth, 
                height: 400,
                localization: {
                    priceFormatter: price => parseFloat(price).toFixed(6)
                },
                watermark: {
                    color: 'rgba(255, 255, 255, 0.4)',
                    visible: true,
                    text: 'CHRTR.IO',
                    fontSize: 16,
                    horzAlign: 'right',
                    vertAlign: 'bottom',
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
                    drawTicks: true
                },
                timeScale: {
                    borderColor: "#252525",
                    timeVisible: true,
                    secondsVisible: false,
                    rightOffset: 2,
                    barSpacing: 3,
                }
            })

        candleSeriesRef.current = chart.addCandlestickSeries({
            upColor: "#00aa40",
            downColor: "#e8093a",
            borderDownColor: "#e8093a",
            borderUpColor: "#00aa40",
            wickDownColor: "#e8093a",
            wickUpColor: "#00aa40",
          })
        console.log(candleSeriesRef.current)
        console.log("chart is loaded")
        setChartLoaded(true)
    }, [])


    return (<div className="chart-wrapper" ref={containerRef}></div> )
}

export default TradeView