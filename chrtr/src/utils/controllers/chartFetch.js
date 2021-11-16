/**
 * 
 * @param {*} token0 
 * @param {*} token1 
 * @returns Candle sticks closure values array
 */
 async function getCandlestickData(token0, token1) {
            
    if(token0 === "" || token1 === "")   
        return 

      const API_URL = `dev_chart/${token0}/${token1}`
      const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        })

      return await response.json()

}

export default getCandlestickData