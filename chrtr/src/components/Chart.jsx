import { createChart, CrosshairMode, PriceScaleMode } from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import TimeFrame from "./TimeFrame";

const LIMIT = 1000;

const Chart = (pair0, pair1) => {
  const chartContainerRef = useRef();
  const chart = useRef();
  const resizeObserver = useRef();

  const [chartData, setChartData] = useState();
  const [candleChart, setCandleChart] = useState();
  const [period, setPeriod] = useState(3600);
  const [loading, setLoading] = useState(false);
  const [tokens, setTokens] = useState([
    "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7",
    "0xb54f16fb19478766a268f172c9480f8da1a7c9c3",
  ]);

  console.log(`Pairs: ${pair0} - ${pair1}`)

  useEffect(() => {
    chart.current = createChart(chartContainerRef.current, {
      width: 600,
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
    });

    const candleSeries = chart.current.addCandlestickSeries({
        upColor: "#00aa40",
        downColor: "#e8093a",
        borderDownColor: "#e8093a",
        borderUpColor: "#00aa40",
        wickDownColor: "#e8093a",
        wickUpColor: "#00aa40",
    });
    setCandleChart(candleSeries);
  }, []);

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
      }`;

      const API =
        "https://api.thegraph.com/subgraphs/name/traderjoe-xyz/dexcandles";

      setLoading(true);
      setChartData();
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query(0),
        }),
      });

      try {
        const res = await response.json();
        let result = res.data.candles.sort((a, b) => a.time - b.time)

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

        //console.log(`isTokenPerAvax ${isTokenPerAvax}`)

    
        //console.log(result)
        setChartData(result);
      } catch (error) {
        console.log(error);
      }
      setLoading(false);
    };

    let controller = new AbortController();
    fetchQuery();
    return () => controller?.abort();
  }, [period, tokens]);

  useEffect(() => {
    if (chartData && candleChart) {
      candleChart.setData(chartData);
    }
  }, [chartData]);

  // Resize chart on container resizes.
  useEffect(() => {
    resizeObserver.current = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      chart.current?.applyOptions({ width, height });
      setTimeout(() => {
        chart.current?.timeScale().fitContent();
      }, 0);
    });

    resizeObserver.current.observe(chartContainerRef.current);

    return () => resizeObserver.current.disconnect();
  }, []);

  return (
    <div className="max-w-7xl px-4 md:px-12 mx-auto">
      <TimeFrame setPeriod={setPeriod} />
      <div ref={chartContainerRef} className="rounded-xl w-full" />
      <div className="flex gap-x-2 mt-4">
        <button
          className={buttonStyle}
          onClick={() => {
            setTokens([
              "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7",
              "0xcc2f1d827b18321254223df4e84de399d9ff116c",
            ]);
          }}
        >
          TIME
        </button>
        <button
          className={buttonStyle}
          onClick={() => {
            setTokens([
              "0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd",
              "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7",
            ]);
          }}
        >
          JOE-WAVAX
        </button>
        <button
          className={buttonStyle}
          onClick={() => {
            setTokens([
              "0x6e84a6216ea6dacc71ee8e6b0a5b7322eebc0fdd",
              "0xa7d7079b0fead91f3e65f86e8915cb59c1a4c664",
            ]);
          }}
        >
          JOE-USDC
        </button>
        <button
          className={buttonStyle}
          onClick={() => {
            setTokens([
              "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7",
              "0xcc2f1d827b18321254223df4e84de399d9ff116c",
            ]);
          }}
        >
          SMRT-WAVAX
        </button>
      </div>
    </div>
  );
};

const buttonStyle = "px-6 py-2 border rounded";

export default Chart;
