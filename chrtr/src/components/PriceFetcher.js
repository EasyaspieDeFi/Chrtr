import React, { useState, useEffect } from "react"
import Chart from 'kaktana-react-lightweight-charts'
import moment from 'moment'

//wss://api.avax.network/ext/bc/C/ws
export const PriceFetcher = () => {

    const [items, setData] = useState()

    useEffect(() => {
        loadGraph()
    }, [])
            
    const pngQuery = (address) => `{
        swaps(first: 100, orderBy: timestamp, orderDirection: desc,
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
                pair {
                    id
                    name
                  }
            transaction {
                id
                timestamp
            }
        }
    }`

    async function loadGraph() {
        // https://thegraph.com/legacy-explorer/subgraph/traderjoe-xyz/dexcandles?query=hruday%20test
        // https://github.com/1inch/dexcandles
        // https://www.epochconverter.com/
        // https://thegraph.com/legacy-explorer/subgraph/canersevince/snowflake-avalanche-mainnet?selected=playground
        // https://api.thegraph.com/subgraphs/name/canersevince/snowflake-avalanche-mainnet
        // https://api.thegraph.com/subgraphs/name/dasconnor/pangolin-dex
        // https://thegraph.com/legacy-explorer/subgraph/traderjoe-xyz/dexcandles?query=JOE%207day%20twap
        // https://github.com/traderjoe-xyz/joe-subgraph-mirror
        // https://api.thegraph.com/subgraphs/name/sushiswap/exchange
        const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange'

        // 300, 900, 1800, 7200, 14400, and 86400
        const response = await fetch(SG_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            //, period: 300
            body: JSON.stringify({
                query: pngQuery("0x454e67025631c065d3cfad6d71e6892f74487a15")
            })
        })

        const resp = await response.json()
        if (response.ok) {
           // console.log(resp)
            let fullData = resp.data
        //    // console.log(fullData)
        //    let call = fullData
            console.log(fullData)
        setData(resp.data)
           
        //     setData(call.map(x => {
        //         return {
        //          time: moment.unix(x.time).format('YYYY-MM-DD'),
        //          open: x.open,
        //          high: x.high,
        //          low: x.low,
        //          close: x.close, 
        //          timeraw: x.time
        //         }
        //     }))
        }
    }

   //console.log(items)

    // const candlestickSeries =  [{
    //     data: (items === undefined || !items) ? [{ time: '2018-10-19', open: 180.34, high: 180.99, low: 178.57, close: 179.85 } ] : items
    // }];

    
    // const chartOptions = {
    //     alignLabels: true,
    //     darkTheme: true,
    //     timeScale: {
    //         rightOffset: 200,
    //         barSpacing: 3,
    //         fixLeftEdge: true,
    //         lockVisibleTimeRangeOnResize: true,
    //         rightBarStaysOnScroll: true,
    //         borderVisible: false,
    //         borderColor: "#fff000",
    //         visible: true,
    //         timeVisible: true,
    //         secondsVisible: false
    //     }
    // };

    const ChartLoad = () => (
        // <Chart options={chartOptions} candlestickSeries={candlestickSeries} autoWidth  />
        <>Nothing</>
    )

    const DataParser = () => (
        <>
        {/* {items && JSON.stringify(items)} */}
      
            {/* {items && items.id} - {items && items.name} */}

            <table>
            <tr>
                <th>Type</th>
                <th>Value</th>
                <th>Amount 0</th>
                <th>Amount 1</th>
                <th>To</th>
                <th>Time</th>
            </tr>
            {items && items.swaps.map((item, k) => (
                 <tr>
                   <td>#</td>
                   <td>${Number(item.amountUSD).toFixed(2)}</td>
                   <td>{Number(item.amount0In).toFixed(2)} JOE</td>
                   <td>{item.amount1Out}</td>
                   <td>{item.to}</td>
                   <td>{ moment.unix(item.timestamp).fromNow()}</td>
                </tr>
            ))}
            </table>

            {/* <ul>
                {items && items.map((item, k) => ( 
                    <li key={`${k}`}>
                      { moment.unix(item.timeraw).format('YYYY-MM-DD, h:mm:ss a')} Open: {Number(item.open).toFixed(2)} - High: {Number(item.high).toFixed(2)} - Low: {Number(item.low).toFixed(2)} - Close: {Number(item.close).toFixed(2)}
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