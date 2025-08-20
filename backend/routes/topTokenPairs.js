import express from "express"
import axios from 'axios'
import config from '../config.js'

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

    const json = JSON.stringify({ query: joeQuery() })
    const response = await axios.post(config.exchange_sg, json, {
        headers: {
            'Content-Type': 'application/json'
        }
    })

    const resp = await response.data
    res.json(resp)
})

export default router