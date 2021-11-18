/**
 * 
 * @param {*} TokenInfo 
 * @returns Array with indexed graph blocks
 */
 import baseurl from '../../baseurl'

 async function getTopTokens() {

    const API_URL = `${baseurl}api/v1/toppairs`
    const response = await fetch(API_URL)
    
    return await response.json()
}

export default getTopTokens