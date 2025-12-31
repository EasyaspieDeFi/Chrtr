import { publicRequest } from "../../requests"

// Fetches the transactions of a marketpair with limit (returns)
// Supports both "ethereum" and "hyperevm" chains
export async function getMarketPairData(marketPair, limit, chain = "ethereum") {
    const response =  await publicRequest.get(`/market?pair=${marketPair}&limit=${limit}&chain=${chain}`)
    return await response.data
}

// Fetches token information price, volume, 24h percentChange
// PriceFetcher.js L251. getTokenInfo(getPairPrice)
export async function getTokenInfo(marketPair) {
    const response = await publicRequest.get(`/token_info?token=${marketPair}`)
    return await response.data
}

// Fetches hourData - Hourly statistics for comparison, untrackedVolumeUSD, txCount
// PriceFetcher.js L98. getPairStats(parsed.symbol)
export async function getPairStats(marketPair) {
    const response =  await publicRequest.get(`/stats?token=${marketPair}`)
    return await response.data
}

// Gets the tokenlist which also powers Search/Search.js. PriceFetcher.js L836 <Searchbar searchList={tokenList}/> 
// Tokenlist is passed to Searchbar in Search.js looped through to list to filter for searched result.
export async function getTokenList() {
    const response = await publicRequest.get(`/tokenlist.json`)
    return await response.data
}

// todo; probably better to just grab this from https://github.com/traderjoe-xyz/joe-tokenlists/blob/main/joe.tokenlist.json
// And rework to just get from tokenlist, now only grabs the images 
// PriceFetcher.js L550. joeTokenList.map((token, key)
export async function getJoeTokenList() {
    const response = await publicRequest.get(`/joe.tokenlist.json`) 
    return await response.data
}

// Searches tokens/pairs via backend provider (Dexscreener)
export async function searchTokens(query, chain = "ethereum") {
    const encoded = encodeURIComponent(query || "")
    const response = await publicRequest.get(`/search?q=${encoded}&chain=${chain}`)
    return await response.data
}
