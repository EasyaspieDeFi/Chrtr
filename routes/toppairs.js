import express from "express"
import fetch from 'cross-fetch'

const router = express.Router()

router.get("/", async (req, res) => {

    const joeQuery = () => `{
        tokens(first: 10, 
          orderBy: volumeUSD, 
          orderDirection: desc
          
        ) {
          symbol
          dayData(orderBy:date, orderDirection: desc, first: 2) {
            priceUSD
            volumeUSD
          }
          id
          volumeUSD
        }
      }`

      const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange'
      const response = await fetch(SG_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              query: joeQuery()
          })
      })

    const resp = await response.json()
    res.json(resp)
})

export default router