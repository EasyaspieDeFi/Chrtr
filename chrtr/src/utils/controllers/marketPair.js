import { publicRequest } from "../../requests"

async function getMarketPairData(marketPair, limit) {
    const response =  await publicRequest.get(`/market?pair=${marketPair}&limit=${limit}`)
    return await response.data
}

export default getMarketPairData
