import fetch from "node-fetch"

export const fetchExchange = async () => {
  const query = () => `{
    token(id: "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7") {
      id
      symbol
      name
      dayData(orderBy: date, orderDirection: desc, first: 1000) {
        priceUSD
        date
      }
    }
  }`

  const API = "https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange"

  const response = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: query(
        "0xb31f66aa3c1e785363f0875a1b74e27b85fd66c7",
        "0xb54f16fb19478766a268f172c9480f8da1a7c9c3"
      ),
    }),
  })

  try {
    const res = await response.json()
    return res.data.token.dayData
  } catch (error) {
    console.log(error)
    return {status: "error", error}
  }
}


