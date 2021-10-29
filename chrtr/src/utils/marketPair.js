/**
 * 
 * @param {*} marketPair 
 * @param {*} displayTradesMAX 
 * @returns Array with indexed graph blocks
 */
async function getMarketPairData(marketPair, displayTradesMAX) {

    const API_URL = `api/${marketPair}/${displayTradesMAX}`
    const response = await fetch(API_URL)
    
    return await response.json()
}

export default getMarketPairData