import fetch from "node-fetch"

const API_KEY = "REDACTED_CREDENTIAL"
const CHAINID = "43114" // Avalanche C-Chain


const response = await fetch(`https://api.covalenthq.com/v1/43114/address/0x454e67025631c065d3cfad6d71e6892f74487a15/transfers_v2/?contract-address=0x6e84a6216eA6dACC71eE8E6b0a5B7322EEbC0fDd&limit=10&key=REDACTED_CREDENTIAL`, {
    method: 'GET'
})
const body = await response.json()


body.data.items.map(x => console.log(`${x.from_address} --  ${x.tx_hash} -- ${x.transfers.quote_rate}`))