import React, { useState, useEffect } from "react"
import Chart from 'kaktana-react-lightweight-charts'
import moment from 'moment'

//wss://api.avax.network/ext/bc/C/ws
export const PriceFetcher = () => {

    const [items, setData] = useState()

    useEffect(() => {
        loadGraph()
    }, [])

    async function loadGraph() {
        //https://thegraph.com/legacy-explorer/subgraph/canersevince/snowflake-avalanche-mainnet?selected=playground
        //https://api.thegraph.com/subgraphs/name/canersevince/snowflake-avalanche-mainnet
        //https://api.thegraph.com/subgraphs/name/dasconnor/pangolin-dex
        const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles'

        // 300, 900, 1800, 7200, 14400, and 86400
        const response = await fetch(SG_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
            query: `
            {
                candles(where: {
                    token0: "0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd", 
                    token1: "0xc7198437980c041c805a1edcba50c1ce5db95118", 
                    period: 14400, time_lte: 1630195200}, 
                    orderBy: time, 
                    orderDirection: desc, 
                    first: 42) 
                {
                  open
                  close
                  low
                  high
                  time
                  period
                }
              }`
            }),
        })

        const resp = await response.json()
        if (response.ok) {
            let fullData = resp.data.candles
           // console.log(fullData)
           let call = fullData

           //console.log(fullData)
           //console.log()

           
            setData(call.map(x => {
                return {
                 time: moment.unix(x.time).format('YYYY-MM-DD'),
                 open: Number(x.open).toFixed(2),
                 high: Number(x.high).toFixed(2),
                 low: Number(x.low).toFixed(2),
                 close: Number(x.close).toFixed(2)
                }
            }))
        }
    }

   console.log(items)

    const candlestickSeries =  [{
        data: (items === undefined || !items) ? [{ time: '2018-10-19', open: 180.34, high: 180.99, low: 178.57, close: 179.85 } ] : items
    }];
    
    const chartOptions = {
        alignLabels: true,
        darkTheme: true,
        timeScale: {
            rightOffset: 12,
            barSpacing: 3,
            fixLeftEdge: true,
            lockVisibleTimeRangeOnResize: true,
            rightBarStaysOnScroll: true,
            borderVisible: false,
            borderColor: "#fff000",
            visible: true,
            timeVisible: true,
            secondsVisible: true
        }
    };

    const ChartLoad = () => (
        <Chart options={chartOptions} candlestickSeries={candlestickSeries} autoWidth  />
    )

    const DataParser = () => (
        <>
        {items && JSON.stringify(items)}
        
        {moment.unix(1629100800).format('YYYY-MM-DD')}
            {/* {items && items.id} - {items && items.name}
            <ul>
                {items && items.swaps.map((item, k) => ( 
                    <li key={`${k}-${item.amountUSD}`}>
                        amountUSD: ${Number(item.amountUSD).toFixed(2)} - {item.pair.name} - {Number(item.pair.token0Price).toFixed(2)}
                        {console.log(item)}
                    </li>
                   
                ))}
            </ul> */}
        </>
    )

    return(
        <>
            <ChartLoad />
            <DataParser />
        </>
    )
}