/**
 * 
 * @param {*} marketPair 
 * @param {*} limit 
 * @returns Array with indexed graph blocks
 */
async function getMarketPairData(marketPair, limit) {

    const API_URL = `api/v1/market?pair=${marketPair}&limit=${limit}`
    const response = await fetch(API_URL)
    
    return await response.json()
}

export default getMarketPairData