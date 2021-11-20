import express from "express"
import fetch from 'cross-fetch'

const router = express.Router()

router.get("/", async (req, res) => {

    let token = req.query.token || "0x454e67025631c065d3cfad6d71e6892f74487a15"
    
    if(!token.toLowerCase()) {
        try {
            throw new Error('Invalid market_pair identifier: must be of format Ethereum Token Address')
        } catch (err) {
            return res.status(400).json({ error: err.toString() })
        }
    }

    const token0 = token.toLowerCase()
    const joeQuery = () => `
    {
      pairs(where: { 
        id: "${token0}"
      }) {
        name
        
        dayData(orderBy:date, orderDirection: desc, first: 1) {
          volumeUSD
          date
        }
        
        hourData(first: 2, 
          orderBy: date, orderDirection: desc) {
            volumeUSD
            date
            txCount
            untrackedVolumeUSD
        }
    }
  }
  `

      const SG_URL = 'https://api.thegraph.com/subgraphs/name/traderjoe-xyz/exchange'
      const response = await fetch(SG_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
              query: joeQuery(token0)
          })
      })

    const resp = await response.json()
    res.json(resp)
})

export default router