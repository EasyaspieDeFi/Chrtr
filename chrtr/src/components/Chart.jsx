import { createChart, CrosshairMode, PriceScaleMode } from "lightweight-charts"
import { useCallback, useEffect, useRef, useState } from "react"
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
            priceFormatter: price => `${parseFloat(price).toFixed(8)}`
        },
        watermark: {
            color: 'rgba(255, 255, 255, 0.1)',
            visible: true,
            text: `${findPair.pair !== undefined && findPair.name.toUpperCase() + "(USD CALCULATION) -"} CHRTR.IO`,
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

  const fetchQuery = useCallback(
    async (type) => {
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
      }`;

      const queryConvert = () => `{
        token(id: "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
          id
          symbol
          name
          dayData(orderBy: date, orderDirection: desc, first: 1000) {
            priceUSD
            date
          }
        }
      }`;

      const API =
        "https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles";

      if (type === "once") setLoading(true);

      const convertResponse = await fetch(
        "https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: queryConvert(),
          }),
        }
      );

      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query(0),
        }),
      });

      try {
        const convertRes = await convertResponse.json()
        let conversionRates = convertRes.data.token.dayData
        let conversionRate = convertRes.data.token.dayData[0].priceUSD

        const res = await response.json()
        // console.log(res);
        // console.log(conversionRate);
        let result = res.data.candles.sort((a, b) => a.time - b.time)
        if(res.errors && res.errors.length > 0) {
            console.log("[0] No chart. Want a chart? Contact @virtualquery on Twitter. :)")
            return setLoading(false)
        }

        let isTokenPerAvax = false;
        if (tokens[0] === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
          isTokenPerAvax = false;
        } else {
          isTokenPerAvax = true;
        }
        if (isTokenPerAvax) {
          result = result.map(({ open, close, high, low, time }) => ({
            open: 1 / parseFloat(open),
            close: 1 / parseFloat(close),
            high: 1 / parseFloat(high),
            low: 1 / parseFloat(low),
            time,
          }));
        }

        result = result.map((d) => {
          let exchange = conversionRates.find((e) => e.date === d.time);
          if (exchange?.priceUSD) conversionRate = exchange.priceUSD;
            // add usdc/usdt not use conversionRate at all

            // any usd pair should not, fix this lol
            if(tokens[0] === "0xc7198437980c041c805a1edcba50c1ce5db95118" || tokens[0] === "0xc7198437980c041c805a1edcba50c1ce5db95118"
            || tokens[1] === "0xc7198437980c041c805a1edcba50c1ce5db95118" || tokens[1] === "0xc7198437980c041c805a1edcba50c1ce5db95118" ||
            tokens[0] === "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664" || tokens[0] === "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664" ||
            tokens[1] === "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664" || tokens[1] === "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664") {
                return {
                    ...d,
                    high: d.high,
                    low: d.low,
                    open: d.open,
                    close: d.close,
                  };
            }

            // if(tokens[0] === "0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd" && tokens[1] === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
            //     return {
            //         ...d,
            //         high: d.high,
            //         low: d.low,
            //         open: d.open,
            //         close: d.close,
            //     };
            // }
            
            return {
                ...d,
                high: d.high * conversionRate,
                low: d.low * conversionRate,
                open: d.open * conversionRate,
                close: d.close * conversionRate,
            };
        });

        setChartData(result);
      } catch (error) {
        console.log(error);
      }

      if (type === "once") setLoading(false);
    },
    [period, tokens]
  );

  // UPDATE DATA EVERY 30 S
  useEffect(() => {
    const interval = setInterval(() => {
      fetchQuery("update");
    }, 30000);
    return () => clearInterval(interval);
  }, [chartData, period, tokens, fetchQuery]);

  // FETCH DATA ONCE
  useEffect(() => {
    let controller = new AbortController();
    fetchQuery("once");
    return () => controller?.abort();
  }, [period, tokens, fetchQuery]);

  // UPDATE CHART DATA
  useEffect(() => {
    if (chartData && candleChart) {
      candleChart.setData(chartData);
    }
  }, [chartData, candleChart]);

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
     {!pairFound ? <span className="no-chart">Charts are still in alpha, there is currently no chart available for this pair.</span> : ''}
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
