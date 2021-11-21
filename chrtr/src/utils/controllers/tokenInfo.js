import { publicRequest } from "../../requests"

async function getTokenInfo(marketPair) {
    const response = await publicRequest.get(`/token_info?token=${marketPair}`)
    return await response.data
}

export default getTokenInfo