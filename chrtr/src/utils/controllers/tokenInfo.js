/**
 * 
 * @param {*} TokenInfo 
 * @returns Array with indexed graph blocks
 */
 import baseurl from '../../baseurl'
 async function getTokenInfo(marketPair) {

    const API_URL = `${baseurl}api/v1/token_info?token=${marketPair}`
    const response = await fetch(API_URL, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
    })
    
    return await response.json()
}

export default getTokenInfo