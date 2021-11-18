import fetch from "node-fetch"

export const fetchCandles = async (
  token0 = "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7",
  token1 = "0xb54f16fb19478766a268f172c9480f8da1a7c9c3",
  duration = 3600,
  first = 1000,
  skip = 0,
  isTokenPerAvax = false,
) => {
  const query = (token0, token1) => `{
    candles(first: ${first}, skip: ${skip}, orderBy: time, orderDirection: desc, where: {
      token0: "${token0}",
      token1: "${token1}",
      period: ${duration},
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
      query: query(token0, token1),
    }),
  })

  try {
    const res = await response.json()
    // if(res.errors) {
    //     return ({status: "error"})
    // }
    let result = res?.data?.candles.sort((a, b) => a.time - b.time)
    // console.log(result)
    // console.log(result === undefined)
    // if(result !== undefined) {
    //     return ({status: "error"})
    // }

    let isTokenPerAvax = false
    if (token0 === "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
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

    // Reverse MIM pairs!
    if (token0 === "0x130966628846bfd36ff31a822705796e8cb8c18d") {
        result = result?.map(({ open, close, high, low, time }) => ({
          open: 1 / parseFloat(open),
          close: 1 / parseFloat(close),
          high: 1 / parseFloat(high),
          low: 1 / parseFloat(low),
          time,
        }));
      } 
      
      //else console.log("not inverting")

      console.log("its here?")
    return result

  } catch (error) {
    console.log(error)
    return ({status: "error"})
    //return ({status: "error", error})
  }
}
