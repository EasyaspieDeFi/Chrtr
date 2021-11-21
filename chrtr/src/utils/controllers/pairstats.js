import { publicRequest } from "../../requests"

async function getPairStats(marketPair) {
    const response =  await publicRequest.get(`/stats?token=${marketPair}`)
    return await response.data
}

export default getPairStats