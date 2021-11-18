/**
 * 
 * @param {*} marketPair 
 * @param {*} limit 
 * @returns Array with indexed graph blocks
 */
import baseurl from '../../baseurl'

async function getMarketPairData(marketPair, limit) {
    
    const API_URL = `${baseurl}api/v1/market?pair=${marketPair}&limit=${limit}`
    const response = await fetch(API_URL, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
    })
    
    return await response.json()
}

export default getMarketPairData