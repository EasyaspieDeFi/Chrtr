import express from "express"
import axios from 'axios'
import config from '../config.js'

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
    }`

    const json = JSON.stringify({ query: joeQuery(token0) })
    const response = await axios.post(config.exchange_sg, json, {
        headers: {
            'Content-Type': 'application/json'
        }
    })

    const resp = await response.data
    res.json(resp)
})

export default router